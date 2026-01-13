import type {
  AudioMessage,
  BufferReadyPayload,
  LooperState,
} from "./types";

export class AudioEngine {
  private context: AudioContext | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private listeners: Map<
    string,
    Set<(payload: Record<string, unknown>) => void>
  > = new Map();
  private state: LooperState = "IDLE";
  private buffer: Float32Array[] = [];
  private sampleRate = 44100;
  private volume = 1.0;
  private loopStart = 0;
  private loopEnd = 0;

  get audioContext(): AudioContext | null {
    return this.context;
  }

  get isRecording(): boolean {
    return this.state === "RECORDING";
  }

  get isPlaying(): boolean {
    return this.state === "PLAYING" || this.state === "OVERDUB";
  }

  get hasBuffer(): boolean {
    return this.buffer.length > 0;
  }

  get bufferLength(): number {
    return this.buffer.length;
  }

  async initialize(): Promise<void> {
    if (this.context) return;

    this.context = new AudioContext();
    this.sampleRate = this.context.sampleRate;

    await this.context.audioWorklet.addModule("./processor.ts");

    this.workletNode = new AudioWorkletNode(this.context, "looper-processor");

    this.workletNode.port.onmessage = this.handleWorkletMessage.bind(this);

    this.workletNode.connect(this.context.destination);

    this.sendMessage({
      type: "INIT",
      payload: { sampleRate: this.sampleRate },
    });
  }

  private handleWorkletMessage(event: MessageEvent<AudioMessage>): void {
    const { type, payload } = event.data;

    if (type === "BUFFER_READY") {
      this.buffer = [];
      const bufferPayload = payload as BufferReadyPayload;
      this.loopEnd = bufferPayload.length;
      this.notifyListeners("bufferReady", payload);
    } else if (type === "LEVEL_UPDATE") {
      this.notifyListeners("levelUpdate", payload);
    }
  }

  private sendMessage(message: AudioMessage): void {
    this.workletNode?.port.postMessage(message);
  }

  on(
    event: string,
    callback: (payload: Record<string, unknown>) => void,
  ): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    return () => {
      this.listeners.get(event)?.delete(callback);
    };
  }

  private notifyListeners(
    event: string,
    payload: Record<string, unknown>,
  ): void {
    this.listeners.get(event)?.forEach((callback) => callback(payload));
  }

  async resume(): Promise<void> {
    if (this.context?.state === "suspended") {
      await this.context.resume();
    }
  }

  startRecording(): void {
    this.state = "RECORDING";
    this.buffer = [];
    this.loopStart = 0;
    this.loopEnd = 0;
    this.sendMessage({ type: "START_RECORDING" });
  }

  stopRecording(): void {
    if (this.state === "RECORDING") {
      this.sendMessage({ type: "STOP_RECORDING" });
    }
  }

  startPlayback(): void {
    if (this.buffer.length === 0) return;
    this.state = "PLAYING";
    this.sendMessage({
      type: "SET_LOOP_POINTS",
      payload: { start: this.loopStart, end: this.loopEnd },
    });
    this.sendMessage({ type: "START_PLAYBACK" });
  }

  stopPlayback(): void {
    if (this.state === "PLAYING" || this.state === "OVERDUB") {
      this.sendMessage({ type: "STOP_PLAYBACK" });
      this.state = "IDLE";
    }
  }

  startOverdub(): void {
    if (this.buffer.length === 0) return;
    this.state = "OVERDUB";
    this.sendMessage({
      type: "SET_LOOP_POINTS",
      payload: { start: this.loopStart, end: this.loopEnd },
    });
    this.sendMessage({ type: "START_OVERDUB" });
  }

  stopOverdub(): void {
    if (this.state === "OVERDUB") {
      this.sendMessage({ type: "STOP_OVERDUB" });
      this.state = "PLAYING";
    }
  }

  toggleRecord(): void {
    if (this.isRecording) {
      this.stopRecording();
    } else {
      this.stopPlayback();
      this.startRecording();
    }
  }

  togglePlay(): void {
    if (this.isPlaying) {
      this.stopPlayback();
    } else {
      if (this.isRecording) {
        this.stopRecording();
      }
      this.startPlayback();
    }
  }

  clear(): void {
    this.stopPlayback();
    this.buffer = [];
    this.loopStart = 0;
    this.loopEnd = 0;
    this.state = "IDLE";
    this.sendMessage({ type: "CLEAR" });
  }

  setVolume(value: number): void {
    this.volume = Math.max(0, Math.min(1, value));
    this.sendMessage({ type: "SET_VOLUME", payload: { volume: this.volume } });
  }

  getWaveformData(): Float32Array {
    if (this.buffer.length === 0) return new Float32Array(0);

    const totalLength = this.buffer.reduce(
      (sum, chunk) => sum + chunk.length,
      0,
    );
    const result = new Float32Array(totalLength);
    let offset = 0;

    for (const chunk of this.buffer) {
      result.set(chunk, offset);
      offset += chunk.length;
    }

    return result;
  }

  dispose(): void {
    this.stopPlayback();
    this.workletNode?.disconnect();
    this.workletNode = null;
    this.context?.close();
    this.context = null;
    this.listeners.clear();
  }
}

export const audioEngine = new AudioEngine();
