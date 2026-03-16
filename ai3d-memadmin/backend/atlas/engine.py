"""Landmark-based stable 3D semantic atlas.

The atlas uses a fixed set of landmark embeddings to define a stable 3D
coordinate system.  New points are positioned relative to the nearest
landmarks rather than re-projecting the entire dataset.

Algorithm:
1. Collect initial embeddings until we have enough for landmarks.
2. Run k-means to select landmark centroids in embedding space.
3. Project landmarks into 3D via PCA (frozen after initialization).
4. For each new embedding, compute distances to all landmarks and
   barycentric-interpolate the 3D position from the k-nearest landmarks.
5. Support local expansion: if a new point is far from all landmarks in
   embedding space, add it as a new landmark and assign a 3D position via
   the same interpolation, then freeze it.
"""

from __future__ import annotations

import logging

import numpy as np
from sklearn.cluster import MiniBatchKMeans
from sklearn.decomposition import PCA

from backend.config import settings

logger = logging.getLogger(__name__)


class SemanticAtlas:
    """Stable 3D projection of high-dimensional embeddings."""

    def __init__(
        self,
        n_landmarks: int | None = None,
        out_dim: int = 3,
        expansion_threshold: float = 0.35,
    ):
        self.n_landmarks = n_landmarks or settings.atlas_landmark_count
        self.out_dim = out_dim
        self.expansion_threshold = expansion_threshold

        # State
        self._landmark_embeddings: np.ndarray | None = None  # (L, D)
        self._landmark_positions: np.ndarray | None = None   # (L, 3)
        self._pca: PCA | None = None
        self._kmeans: MiniBatchKMeans | None = None
        self._cluster_kmeans: MiniBatchKMeans | None = None  # separate clustering (k=5-7)
        self._initialized = False
        self._buffer: list[np.ndarray] = []

    @property
    def initialized(self) -> bool:
        return self._initialized

    @property
    def landmark_count(self) -> int:
        if self._landmark_embeddings is None:
            return 0
        return len(self._landmark_embeddings)

    def get_landmark_embeddings(self) -> list[list[float]]:
        if self._landmark_embeddings is None:
            return []
        return self._landmark_embeddings.tolist()

    def get_landmark_positions(self) -> list[list[float]]:
        if self._landmark_positions is None:
            return []
        return self._landmark_positions.tolist()

    # ── Initialization ──────────────────────────────────────────────

    def initialize_from_embeddings(self, embeddings: list[list[float]]) -> None:
        """Build landmarks from a batch of existing embeddings."""
        arr = np.array(embeddings, dtype=np.float32)
        n_samples = len(arr)

        n_clusters = min(self.n_landmarks, n_samples)
        if n_clusters < 2:
            logger.warning("Not enough embeddings to initialize atlas (%d)", n_samples)
            return

        self._kmeans = MiniBatchKMeans(n_clusters=n_clusters, random_state=42, n_init=3)
        self._kmeans.fit(arr)
        centroids = self._kmeans.cluster_centers_  # (L, D)

        self._pca = PCA(n_components=self.out_dim, random_state=42)
        self._pca.fit(arr)
        positions = self._pca.transform(centroids)  # (L, 3)

        # Use ALL embeddings (not just 3 centroids) for normalization bounds
        # 3 centroids can't span 3D — they're always coplanar
        all_pca = self._pca.transform(arr)         # (N, 3) full dataset in PCA space
        raw_pca = self._pca.transform(centroids)   # (L, 3) centroids in PCA space

        self._pca_raw_mean = np.zeros(self.out_dim, dtype=np.float32)
        self._pca_raw_half_range = np.ones(self.out_dim, dtype=np.float32)
        for dim in range(self.out_dim):
            col = all_pca[:, dim]  # full dataset for range estimation
            self._pca_raw_mean[dim] = col.mean()
            spread = col.max() - col.min()
            if spread > 1e-9:
                self._pca_raw_half_range[dim] = spread / 2.0

        # Normalize centroid positions with all-embeddings stats
        for dim in range(self.out_dim):
            positions[:, dim] = (raw_pca[:, dim] - self._pca_raw_mean[dim]) / self._pca_raw_half_range[dim]

        self._landmark_embeddings = centroids.astype(np.float32)
        self._landmark_positions = positions.astype(np.float32)

        # Separate clustering for meaningful semantic groups (independent of landmark count)
        # Normalize embeddings before clustering so euclidean KMeans ≈ cosine similarity
        norms = np.linalg.norm(arr, axis=1, keepdims=True)
        norms = np.where(norms < 1e-9, 1.0, norms)
        arr_normed = arr / norms

        n_clusters_semantic = min(7, max(2, n_samples // 3))
        self._cluster_kmeans = MiniBatchKMeans(
            n_clusters=n_clusters_semantic, random_state=42, n_init=3
        )
        self._cluster_kmeans.fit(arr_normed)

        self._initialized = True
        self._buffer.clear()
        logger.info(
            "Atlas initialized with %d landmarks from %d embeddings",
            n_clusters,
            n_samples,
        )

    def assign_cluster(self, embedding: list[float]) -> int:
        """Return the cluster index for an embedding using dedicated k-means clustering.

        Note: cluster_id is separate from landmark_id. We use a fixed-k
        clustering (k=min(7, n_landmarks)) for meaningful semantic groups,
        independent of the (possibly expanded) landmark set.
        Embeddings are L2-normalized before prediction so euclidean KMeans ≈ cosine.
        """
        if not self._initialized or self._cluster_kmeans is None:
            return -1
        emb = np.array(embedding, dtype=np.float32).reshape(1, -1)
        norm = np.linalg.norm(emb)
        if norm > 1e-9:
            emb = emb / norm
        return int(self._cluster_kmeans.predict(emb)[0])

    def compute_similarity_edges(
        self, embeddings: list[list[float]], node_ids: list[str], threshold: float = 0.70
    ) -> list[dict]:
        """Return edges between node pairs whose cosine similarity exceeds threshold.

        NOTE: Does NOT refit cluster model — cluster IDs remain stable.
        Call initialize_from_embeddings() explicitly to refresh clustering.
        Returns list of {source, target, similarity}.
        """
        if len(embeddings) < 2:
            return []
        arr = np.array(embeddings, dtype=np.float32)

        # Normalize for cosine similarity
        norms = np.linalg.norm(arr, axis=1, keepdims=True)
        norms = np.where(norms < 1e-9, 1.0, norms)
        normed = arr / norms
        sims = normed @ normed.T  # (N, N) cosine similarity matrix

        edges = []
        n = len(node_ids)
        for i in range(n):
            for j in range(i + 1, n):
                s = float(sims[i, j])
                if s >= threshold:
                    edges.append({
                        "source": node_ids[i],
                        "target": node_ids[j],
                        "similarity": round(s, 3),
                    })
        return edges

    def buffer_embedding(self, embedding: list[float]) -> bool:
        """Buffer an embedding for deferred initialization. Returns True if atlas auto-initialized."""
        self._buffer.append(np.array(embedding, dtype=np.float32))
        threshold = max(self.n_landmarks + 1, 4)
        if len(self._buffer) >= threshold:
            self.initialize_from_embeddings([v.tolist() for v in self._buffer])
            return True
        return False

    def pre_init_position(self, embedding: list[float]) -> list[float]:
        """Generate a spread-out position for a node before atlas is initialized.

        Uses the embedding vector's first few dimensions normalized to a sphere.
        """
        emb = np.array(embedding[:self.out_dim], dtype=np.float32)
        norm = np.linalg.norm(emb)
        if norm > 0:
            return (emb / norm * 0.3).tolist()
        return [0.0, 0.0, 0.0]

    # ── Projection ──────────────────────────────────────────────────

    def project(self, embedding: list[float], k: int = 5) -> list[float]:
        """Project a single embedding into the atlas 3D space.

        Uses PCA transform directly, then normalizes relative to
        cached landmark PCA statistics for consistent scale.
        """
        if not self._initialized:
            raise RuntimeError("Atlas not initialized – call initialize_from_embeddings first")

        emb = np.array(embedding, dtype=np.float32).reshape(1, -1)
        raw = self._pca.transform(emb)[0]  # (3,)

        # Normalize using cached landmark PCA stats (same transform as init)
        for dim in range(self.out_dim):
            raw[dim] = (raw[dim] - self._pca_raw_mean[dim]) / self._pca_raw_half_range[dim]

        return raw.tolist()

    def project_batch(self, embeddings: list[list[float]], k: int = 5) -> list[list[float]]:
        """Project a batch of embeddings."""
        return [self.project(e, k=k) for e in embeddings]

    # ── Local expansion ─────────────────────────────────────────────

    def maybe_expand(self, embedding: list[float]) -> bool:
        """Add a new landmark if the embedding is far from all existing ones.

        Returns True if expansion occurred.
        """
        if not self._initialized:
            return False

        emb = np.array(embedding, dtype=np.float32)
        dists = np.linalg.norm(self._landmark_embeddings - emb, axis=1)
        min_dist = float(dists.min())

        if min_dist > self.expansion_threshold:
            new_pos = np.array(self.project(embedding), dtype=np.float32)
            # Shift slightly outward to avoid overlap
            direction = new_pos / (np.linalg.norm(new_pos) + 1e-9)
            new_pos = new_pos + direction * 0.05

            self._landmark_embeddings = np.vstack(
                [self._landmark_embeddings, emb.reshape(1, -1)]
            )
            self._landmark_positions = np.vstack(
                [self._landmark_positions, new_pos.reshape(1, -1)]
            )
            logger.info(
                "Atlas expanded: new landmark at dist=%.3f (total=%d)",
                min_dist,
                len(self._landmark_embeddings),
            )
            return True
        return False
