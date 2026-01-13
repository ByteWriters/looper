interface WaveformProps {
  data: Float32Array;
  currentPosition?: number;
  isRecording?: boolean;
  width?: number;
  height?: number;
}

export function Waveform({
  data,
  currentPosition = 0,
  isRecording = false,
  width = 800,
  height = 100,
}: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = "#1a1a1a";
    ctx.fillRect(0, 0, width, height);

    if (data.length === 0) return;

    const centerY = height / 2;
    const samplesPerPixel = Math.max(1, Math.floor(data.length / width));

    ctx.beginPath();
    ctx.strokeStyle = isRecording ? "#ff4444" : "#4a9eff";
    ctx.lineWidth = 1.5;

    for (let x = 0; x < width; x++) {
      const sampleStart = x * samplesPerPixel;
      let min = 1;
      let max = -1;

      for (
        let i = 0;
        i < samplesPerPixel && sampleStart + i < data.length;
        i++
      ) {
        const sample = data[sampleStart + i];
        if (sample < min) min = sample;
        if (sample > max) max = sample;
      }

      const y1 = centerY + min * centerY;
      const y2 = centerY + max * centerY;

      if (x === 0) {
        ctx.moveTo(x, y1);
      } else {
        ctx.lineTo(x, y1);
      }
      ctx.lineTo(x, y2);
    }

    ctx.stroke();

    if (currentPosition > 0 && !isRecording) {
      const playheadX = (currentPosition / data.length) * width;
      ctx.beginPath();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.moveTo(playheadX, 0);
      ctx.lineTo(playheadX, height);
      ctx.stroke();
    }

    if (isRecording) {
      ctx.fillStyle = "rgba(255, 68, 68, 0.1)";
      ctx.fillRect(width - 20, 0, 20, height);
    }
  }, [data, currentPosition, isRecording, width, height]);

  return <canvas ref={canvasRef} style={{ width, height }} />;
}

import { useEffect, useRef } from "react";
