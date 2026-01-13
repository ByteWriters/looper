export type LooperState = "IDLE" | "RECORDING" | "PLAYING" | "OVERDUB";

export interface AudioMessage {
  type:
    | "INIT"
    | "START_RECORDING"
    | "STOP_RECORDING"
    | "START_PLAYBACK"
    | "STOP_PLAYBACK"
    | "START_OVERDUB"
    | "STOP_OVERDUB"
    | "CLEAR"
    | "SET_VOLUME"
    | "SET_LOOP_POINTS"
    | "BUFFER_READY"
    | "LEVEL_UPDATE";
  timestamp?: number;
  payload?: Record<string, unknown>;
}

export interface BufferReadyPayload {
  length: number;
  sampleRate: number;
  channels: number;
}

export interface LevelUpdatePayload {
  left: number;
  right: number;
}

export interface LoopPointsPayload {
  start: number;
  end: number;
}

export interface AudioEngineConfig {
  bufferSize?: number;
  channels?: number;
}

export interface TrackState {
  id: string;
  buffer: Float32Array | null;
  volume: number;
  muted: boolean;
  loopStart: number;
  loopEnd: number;
}
