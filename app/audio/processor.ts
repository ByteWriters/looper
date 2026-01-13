type LooperState = "IDLE" | "RECORDING" | "PLAYING" | "OVERDUB";

type AudioMessageType =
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

interface AudioMessage {
  type: AudioMessageType;
  timestamp?: number;
  payload?: Record<string, unknown>;
}

declare class AudioWorkletProcessor extends EventTarget {
  readonly port: MessagePort;
  process(
    inputs: Float32Array[][],
    outputs: Float32Array[][],
    parameters: AudioParamMap,
  ): boolean;
}

registerProcessor(
  "looper-processor",
  class LooperProcessor extends AudioWorkletProcessor {
    private state: LooperState = "IDLE";
    private buffer: Float32Array[] = [];
    private recordIndex = 0;
    private playIndex = 0;
    private volume = 1.0;
    private loopStart = 0;
    private loopEnd = 0;
    private sampleRate = 44100;
    private fadeSamples = 128;
    private inputCache: Float32Array[] = [];

    constructor() {
      super();
      this.port.onmessage = this.handleMessage.bind(this);
    }

    handleMessage(event: MessageEvent<AudioMessage>) {
      const { type, payload } = event.data;

      switch (type) {
        case "INIT":
          if (payload?.sampleRate) {
            this.sampleRate = payload.sampleRate as number;
          }
          break;

        case "START_RECORDING":
          this.state = "RECORDING";
          this.buffer = [];
          this.recordIndex = 0;
          this.inputCache = [];
          break;

        case "STOP_RECORDING":
          this.state = "IDLE";
          this.finishRecording();
          break;

        case "START_PLAYBACK":
          this.state = "PLAYING";
          this.playIndex = this.loopStart;
          break;

        case "STOP_PLAYBACK":
          this.state = "IDLE";
          break;

        case "START_OVERDUB":
          this.state = "OVERDUB";
          this.playIndex = this.loopStart;
          break;

        case "STOP_OVERDUB":
          this.state = "PLAYING";
          break;

        case "CLEAR":
          this.buffer = [];
          this.state = "IDLE";
          break;

        case "SET_VOLUME":
          if (payload?.volume !== undefined) {
            this.volume = payload.volume as number;
          }
          break;

        case "SET_LOOP_POINTS":
          if (payload?.start !== undefined && payload?.end !== undefined) {
            this.loopStart = payload.start as number;
            this.loopEnd = payload.end as number;
          }
          break;
      }
    }

    finishRecording() {
      if (this.buffer.length > 0) {
        const flatBuffer = this.flattenBuffer(this.buffer);
        const fadedBuffer = this.applyEnvelope(flatBuffer);
        this.buffer = this.chunkBuffer(fadedBuffer);
        this.loopEnd = this.buffer.length;
        this.port.postMessage({
          type: "BUFFER_READY",
          payload: {
            length: this.buffer.length,
            sampleRate: this.sampleRate,
            channels: this.buffer[0]?.length || 1,
          },
        });
      }
    }

    flattenBuffer(chunks: Float32Array[]): Float32Array {
      if (chunks.length === 0) return new Float32Array(0);
      const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
      const result = new Float32Array(totalLength);
      let offset = 0;
      for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.length;
      }
      return result;
    }

    chunkBuffer(buffer: Float32Array): Float32Array[] {
      const chunkSize = 128;
      const chunks: Float32Array[] = [];
      for (let i = 0; i < buffer.length; i += chunkSize) {
        chunks.push(buffer.slice(i, i + chunkSize));
      }
      return chunks;
    }

    applyEnvelope(buffer: Float32Array): Float32Array {
      if (buffer.length < this.fadeSamples * 2) return buffer;
      const result = new Float32Array(buffer);

      for (let i = 0; i < this.fadeSamples; i++) {
        const gain = i / this.fadeSamples;
        result[i] *= gain;
      }

      for (let i = buffer.length - this.fadeSamples; i < buffer.length; i++) {
        const gain =
          1 - (i - (buffer.length - this.fadeSamples)) / this.fadeSamples;
        result[i] *= gain;
      }

      return result;
    }

    process(inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
      const input = inputs[0];
      const output = outputs[0];

      if (!input || input.length === 0) return true;

      const inputData = input[0];
      const maxLevel = this.getPeakLevel(inputData);

      this.port.postMessage({
        type: "LEVEL_UPDATE",
        payload: { left: maxLevel, right: maxLevel },
      });

      if (this.state === "RECORDING") {
        this.buffer.push(inputData.slice());
      } else if (this.state === "PLAYING" || this.state === "OVERDUB") {
        if (this.buffer.length > 0) {
          for (let channel = 0; channel < output.length; channel++) {
            const outputData = output[channel];
            const bufferData = this.buffer[this.playIndex % this.buffer.length];

            if (bufferData) {
              for (let i = 0; i < outputData.length; i++) {
                outputData[i] = bufferData[i] * this.volume;
              }
            }
          }

          this.playIndex++;
          if (this.loopEnd > 0 && this.playIndex >= this.loopEnd) {
            this.playIndex = this.loopStart;
          }
        }
      }

      if (this.state === "OVERDUB" && inputData) {
        this.buffer.push(inputData.slice());
        this.loopEnd = this.buffer.length;
      }

      return true;
    }

    getPeakLevel(buffer: Float32Array): number {
      let peak = 0;
      for (let i = 0; i < buffer.length; i++) {
        const abs = Math.abs(buffer[i]);
        if (abs > peak) peak = abs;
      }
      return peak;
    }
  },
);
