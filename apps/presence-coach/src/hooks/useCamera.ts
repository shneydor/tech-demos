import { useCallback, useEffect, useRef, useState } from "react";

export function useCamera() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const live = useRef<MediaStream | null>(null);
  const request = useRef(0);

  const stop = useCallback(() => {
    request.current++;
    live.current?.getTracks().forEach((track) => track.stop());
    live.current = null;
    setStream(null);
  }, []);

  const start = useCallback(async (): Promise<MediaStream | null> => {
    const id = ++request.current;
    setError(null);
    try {
      if (!navigator.mediaDevices) throw new Error("unavailable");
      const next = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 360 }, facingMode: "user" },
        audio: false,
      });
      if (id !== request.current) {
        next.getTracks().forEach((track) => track.stop());
        return null;
      }
      live.current = next;
      setStream(next);
      return next;
    } catch (cause) {
      const blocked = cause instanceof DOMException && cause.name === "NotAllowedError";
      if (id === request.current) {
        setError(blocked ? "The browser blocked the camera." : "No camera could be opened.");
      }
      return null;
    }
  }, []);

  useEffect(() => stop, [stop]);

  return { stream, error, start, stop };
}
