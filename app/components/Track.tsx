import { Waveform } from "./Waveform";
import { LevelMeter } from "./LevelMeter";

interface TrackProps {
  waveformData: Float32Array;
  level: { left: number; right: number };
  volume: number;
  isPlaying: boolean;
  isRecording: boolean;
  onVolumeChange: (value: number) => void;
}

export function Track({
  waveformData,
  level,
  volume,
  isPlaying,
  isRecording,
  onVolumeChange,
}: TrackProps) {
  return (
    <div
      className={`track ${isRecording ? "recording" : ""} ${isPlaying ? "playing" : ""}`}
    >
      <div className="track-header">
        <div className="track-info">
          <span className="track-label">Track 1</span>
          <span className="track-status">
            {isRecording ? "Recording..." : isPlaying ? "Playing" : "Ready"}
          </span>
        </div>
        <div className="track-controls">
          <div className="volume-control">
            <label>Vol</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            />
            <span className="volume-value">{Math.round(volume * 100)}%</span>
          </div>
        </div>
      </div>
      <div className="track-waveform">
        <Waveform
          data={waveformData}
          isRecording={isRecording}
          width={700}
          height={80}
        />
      </div>
      <div className="track-meter">
        <LevelMeter level={level.left} />
      </div>
    </div>
  );
}
