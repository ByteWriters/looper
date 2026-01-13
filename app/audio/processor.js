registerProcessor(
  "looper-processor",
  class LooperProcessor extends AudioWorkletProcessor {
    constructor(options) {
      super();
      this.state = "IDLE";
      this.buffer = [];
      this.recordIndex = 0;
      this.playIndex = 0;
      this.volume = 1.0;
      this.loopStart = 0;
      this.loopEnd = 0;
      this.sampleRate = 44100;
      this.fadeSamples = 128;
      this.inputCache = [];
      this.port.onmessage = this.handleMessage.bind(this);
    }

    handleMessage(event) {
      const { type, payload } = event.data;

      switch (type) {
        case "INIT":
          if (payload?.sampleRate) {
            this.sampleRate = payload.sampleRate;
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
            this.volume = payload.volume;
          }
          break;

        case "SET_LOOP_POINTS":
          if (payload?.start !== undefined && payload?.end !== undefined) {
            this.loopStart = payload.start;
            this.loopEnd = payload.end;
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

    flattenBuffer(chunks) {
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

    chunkBuffer(buffer) {
      const chunkSize = 128;
      const chunks = [];
      for (let i = 0; i < buffer.length; i += chunkSize) {
        chunks.push(buffer.slice(i, i + chunkSize));
      }
      return chunks;
    }

    applyEnvelope(buffer) {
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

    process(inputs, outputs) {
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

    getPeakLevel(buffer) {
      let peak = 0;
      for (let i = 0; i < buffer.length; i++) {
        const abs = Math.abs(buffer[i]);
        if (abs > peak) peak = abs;
      }
      return peak;
    }
  },
);
