import { useEffect, useState } from "react";
import { TransportControls } from "./components/TransportControls";
import { Track } from "./components/Track";
import { useAudioEngine } from "./hooks/useAudioEngine";
import "./index.css";

export function App() {
  const {
    isInitialized,
    isRecording,
    isPlaying,
    hasBuffer,
    level,
    volume,
    initialize,
    resume,
    toggleRecord,
    togglePlay,
    clear,
    setVolume,
    getWaveformData,
  } = useAudioEngine();

  const [waveformData, setWaveformData] = useState<Float32Array>(
    new Float32Array(0),
  );
  const [needsInit, setNeedsInit] = useState(true);

  useEffect(() => {
    if (isInitialized && hasBuffer) {
      setWaveformData(getWaveformData());
    }
  }, [isInitialized, hasBuffer, getWaveformData]);

  const handleStart = async () => {
    if (needsInit) {
      await initialize();
      setNeedsInit(false);
    }
    await resume();
  };

  return (
    <div className="looper-app">
      <header className="looper-header">
        <h1>Looper</h1>
        <p className="subtitle">Chrome Audio Looper Station</p>
      </header>

      {!isInitialized && needsInit && (
        <div className="init-overlay">
          <div className="init-content">
            <h2>Ready to Start</h2>
            <p>Click below to initialize the audio engine</p>
            <button className="start-btn" onClick={handleStart}>
              Start Looper
            </button>
          </div>
        </div>
      )}

      <main className="looper-main">
        <TransportControls
          isRecording={isRecording}
          isPlaying={isPlaying}
          hasBuffer={hasBuffer}
          onRecord={toggleRecord}
          onPlay={togglePlay}
          onClear={clear}
        />

        <div className="track-section">
          {hasBuffer ? (
            <Track
              waveformData={waveformData}
              level={level}
              volume={volume}
              isPlaying={isPlaying}
              isRecording={isRecording}
              onVolumeChange={setVolume}
            />
          ) : (
            <div className="empty-track">
              <div className="empty-icon">
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </div>
              <p>Press Record to start your first loop</p>
            </div>
          )}
        </div>

        <div className="status-bar">
          <div className="status-item">
            <span className="status-label">Status</span>
            <span
              className={`status-value ${isRecording ? "recording" : isPlaying ? "playing" : "idle"}`}
            >
              {isRecording ? "Recording" : isPlaying ? "Playing" : "Idle"}
            </span>
          </div>
          <div className="status-item">
            <span className="status-label">Buffer</span>
            <span className="status-value">
              {hasBuffer ? `${waveformData.length} samples` : "Empty"}
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
