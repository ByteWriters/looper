import { useCallback, useEffect, useRef, useState } from "react";

import { audioEngine } from "../audio/main";

export function useAudioEngine() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasBuffer, setHasBuffer] = useState(false);
  const [level, setLevel] = useState({ left: 0, right: 0 });
  const [volume, setVolumeState] = useState(1.0);
  const unsubscribeRef = useRef<(() => void)[]>([]);

  useEffect(() => {
    const unsubscribers: (() => void)[] = [];

    unsubscribers.push(
      audioEngine.on("bufferReady", () => {
        setHasBuffer(audioEngine.hasBuffer);
        setIsRecording(false);
      }),
    );

    unsubscribers.push(
      audioEngine.on("levelUpdate", (payload) => {
        setLevel(payload as { left: number; right: number });
      }),
    );

    unsubscribeRef.current = unsubscribers;

    return () => {
      unsubscribers.forEach((unsub) => unsub());
      unsubscribeRef.current = [];
    };
  }, []);

  const initialize = useCallback(async () => {
    if (isInitialized) return;
    await audioEngine.initialize();
    setIsInitialized(true);
    setHasBuffer(audioEngine.hasBuffer);
  }, [isInitialized]);

  const resume = useCallback(async () => {
    await audioEngine.resume();
  }, []);

  const toggleRecord = useCallback(() => {
    if (!isInitialized) return;
    audioEngine.toggleRecord();
    setIsRecording(audioEngine.isRecording);
    setIsPlaying(audioEngine.isPlaying);
  }, [isInitialized]);

  const togglePlay = useCallback(() => {
    if (!isInitialized) return;
    audioEngine.togglePlay();
    setIsPlaying(audioEngine.isPlaying);
    setIsRecording(audioEngine.isRecording);
  }, [isInitialized]);

  const clear = useCallback(() => {
    if (!isInitialized) return;
    audioEngine.clear();
    setHasBuffer(false);
    setIsPlaying(false);
    setIsRecording(false);
  }, [isInitialized]);

  const setVolume = useCallback((value: number) => {
    audioEngine.setVolume(value);
    setVolumeState(value);
  }, []);

  const getWaveformData = useCallback(() => {
    return audioEngine.getWaveformData();
  }, []);

  useEffect(() => {
    return () => {
      unsubscribeRef.current.forEach((unsub) => unsub());
      audioEngine.dispose();
    };
  }, []);

  return {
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
  };
}
