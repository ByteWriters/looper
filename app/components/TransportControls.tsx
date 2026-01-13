interface TransportControlsProps {
  isRecording: boolean;
  isPlaying: boolean;
  hasBuffer: boolean;
  onRecord: () => void;
  onPlay: () => void;
  onClear: () => void;
}

export function TransportControls({
  isRecording,
  isPlaying,
  hasBuffer,
  onRecord,
  onPlay,
  onClear,
}: TransportControlsProps) {
  return (
    <div className="transport-controls">
      <button
        className={`transport-btn record-btn ${isRecording ? "active" : ""}`}
        onClick={onRecord}
        disabled={!hasBuffer && !isRecording}
        title="Record"
      >
        <div className="btn-indicator" />
        <span>Record</span>
      </button>

      <button
        className={`transport-btn play-btn ${isPlaying ? "active" : ""}`}
        onClick={onPlay}
        disabled={!hasBuffer && !isRecording}
        title={isPlaying ? "Stop" : "Play"}
      >
        <div className="btn-indicator" />
        <span>{isPlaying ? "Stop" : "Play"}</span>
      </button>

      <button
        className="transport-btn clear-btn"
        onClick={onClear}
        disabled={!hasBuffer}
        title="Clear"
      >
        <span>Clear</span>
      </button>
    </div>
  );
}
