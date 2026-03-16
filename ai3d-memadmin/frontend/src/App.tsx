/**
 * Root application component – assembles 3D scene + overlay HUD panels.
 */
import { useEffect } from 'react';
import { AtlasScene } from './scene/AtlasScene';
import { StatusHUD } from './components/StatusHUD';
import { NodeInspector } from './components/NodeInspector';
import { TrajectoryHUD } from './components/TrajectoryHUD';
import { EventInput } from './components/EventInput';
import { AgentChat } from './components/AgentChat';
import { TimelineScrubber } from './components/TimelineScrubber';
import { MathTutorial } from './components/MathTutorial';
import { VoiceMic } from './components/VoiceMic';
import { SubtitleBar } from './components/SubtitleBar';
import { connectWebSocket, disconnectWebSocket } from './streaming/ws';

export function App() {
  useEffect(() => {
    connectWebSocket();
    return () => disconnectWebSocket();
  }, []);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {/* 3D Canvas (fills entire viewport) */}
      <AtlasScene />

      {/* Overlay HUD panels */}
      <StatusHUD />
      <NodeInspector />
      <TrajectoryHUD />
      <TimelineScrubber />
      <EventInput />
      <VoiceMic />
      <AgentChat />
      <SubtitleBar />
      <MathTutorial />
    </div>
  );
}
