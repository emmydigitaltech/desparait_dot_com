"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export default function LiveCamera({
  onCapture,
}: {
  onCapture: (blob: Blob | null) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const start = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setError("Camera unavailable. Allow camera access in your browser and try again.");
    }
  }, []);

  useEffect(() => {
    void start();
    return stop;
  }, [start, stop]);

  function snap() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const size = Math.min(video.videoWidth, video.videoHeight);
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const sx = (video.videoWidth - size) / 2;
    const sy = (video.videoHeight - size) / 2;
    ctx.drawImage(video, sx, sy, size, size, 0, 0, 720, 720);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setPreview(URL.createObjectURL(blob));
        onCapture(blob);
        stop();
      },
      "image/jpeg",
      0.85
    );
  }

  function retake() {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    onCapture(null);
    void start();
  }

  return (
    <div className="dp-cam">
      {error && <p className="dp-cam-error">{error}</p>}
      <video
        ref={videoRef}
        playsInline
        muted
        style={{
          display: preview ? "none" : "block",
          width: "100%",
          maxWidth: 320,
          aspectRatio: "1 / 1",
          objectFit: "cover",
          borderRadius: 12,
          transform: "scaleX(-1)",
        }}
      />
      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview}
          alt="Your headshot"
          style={{ width: "100%", maxWidth: 320, aspectRatio: "1 / 1", objectFit: "cover", borderRadius: 12 }}
        />
      )}
      <div style={{ marginTop: 8 }}>
        {preview ? (
          <button type="button" onClick={retake}>Retake</button>
        ) : (
          <button type="button" onClick={snap} disabled={!!error}>Take photo</button>
        )}
      </div>
    </div>
  );
}
