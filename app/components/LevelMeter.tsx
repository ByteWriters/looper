interface LevelMeterProps {
  level: number;
  orientation?: "horizontal" | "vertical";
  width?: number;
  height?: number;
}

export function LevelMeter({
  level,
  orientation = "vertical",
  width = 12,
  height = 80,
}: LevelMeterProps) {
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (leftRef.current) {
      const normalizedLevel = Math.min(1, Math.max(0, level));
      const heightPercent = normalizedLevel * 100;
      leftRef.current.style.height = `${heightPercent}%`;

      if (normalizedLevel > 0.9) {
        leftRef.current.classList.add("clipping");
      } else {
        leftRef.current.classList.remove("clipping");
      }
    }
  }, [level]);

  if (orientation === "horizontal") {
    return (
      <div className="level-meter horizontal">
        <div
          ref={leftRef}
          className="meter-bar"
          style={{ width: `${level * 100}%` }}
        />
      </div>
    );
  }

  return (
    <div className="level-meter vertical" style={{ width, height }}>
      <div className="meter-track">
        <div ref={leftRef} className="meter-bar" />
      </div>
    </div>
  );
}

import { useEffect, useRef } from "react";
