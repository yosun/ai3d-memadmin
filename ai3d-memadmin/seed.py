import urllib.request, json, time
URL = 'https://ai3d-memadmin-591170576088.us-central1.run.app/api/events'
events = [
    'How to bake sourdough bread with wild yeast starter',
    'Deep learning architectures transformers vs convolutional neural networks',
    'Impressionist paintings by Claude Monet and the water lilies series',
    'Jazz improvisation techniques for saxophone and trumpet',
    'Quantum mechanics and the double slit experiment',
    'Growing tomatoes and herbs in a backyard garden',
    'REST API design patterns and microservice communication',
    'Philosophy of existentialism by Sartre and Camus',
    'Ancient Greek mythology Zeus Athena and the Trojan War',
    'Machine learning model deployment with Kubernetes containers',
    'Cooking Thai green curry with coconut milk and lemongrass',
    'Bach fugues and baroque counterpoint music theory',
    'Introduction to leather craft and hand stitching techniques',
    'Climate change science and carbon emissions reduction',
]
for e in events:
    data = json.dumps({'modality':'text','content_text':e,'source':'user'}).encode()
    req = urllib.request.Request(URL, data=data, headers={'Content-Type':'application/json'})
    resp = urllib.request.urlopen(req)
    print(f'{resp.status}: {e[:50]}')
    time.sleep(0.5)
print('Done')
