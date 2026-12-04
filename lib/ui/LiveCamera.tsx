"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Stage = "intro" | "live" | "done";

const btn: React.CSSProperties = {
  width: "100%",
  padding: "12px 16px",
  borderRadius: 10,
  fontWeight: 700,
  fontSize: 15,
  cursor: "pointer",
  border: "none",
  background: "#ffd814",
  color: "#111",
};
const btnGhost: React.CSSProperties = {
  ...btn,
  background: "transparent",
  color: "var(--dp-fg)",
  border: "1px solid var(--dp-line)",
};
const box: React.CSSProperties = {
  width: "100%",
  maxWidth: 320,
  aspectRatio: "1 / 1",
  objectFit: "cover",
  borderRadius: 12,
};

export default function LiveCamera({
  onCapture,
}: {
  onCapture: (blob: Blob | null) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [stage, setStage] = useState<Stage>("intro");
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  async function start() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setStage("live");
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setStage("intro");
      setError("Camera unavailable. Allow camera access in your browser settings and try again.");
    }
  }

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
        setStage("done");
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
    <div>
      {stage === "intro" && (
        <div
          style={{
            border: "1px solid var(--dp-line)",
            background: "var(--dp-soft)",
            borderRadius: 12,
            padding: 16,
          }}
        >
          <p style={{ fontWeight: 700, marginBottom: 8 }}>Before you start</p>
          <ul style={{ fontSize: 13, lineHeight: 1.6, paddingLeft: 18, listStyle: "disc", marginBottom: 12 }}>
            <li>Find a well-lit spot. Face a window or light, not the other way round.</li>
            <li>Remove your cap, sunglasses and face mask.</li>
            <li>Look straight at the camera with your whole face in the frame.</li>
            <li>Make sure you are alone in the shot, with a plain background if possible.</li>
          </ul>
          <p style={{ fontSize: 12, opacity: 0.8, marginBottom: 14 }}>
            <b>Your privacy:</b> this photo is used only once, to compare your face with your
            student ID. It is never shown publicly, and it is deleted after your
            verification is reviewed.
          </p>
          {error && <p style={{ color: "#e5484d", fontSize: 13, marginBottom: 10 }}>{error}</p>}
          <button type="button" onClick={start} style={btn}>
            Start verification
          </button>
        </div>
      )}

      <video
        ref={videoRef}
        playsInline
        muted
        style={{
          ...box,
          display: stage === "live" ? "block" : "none",
          transform: "scaleX(-1)",
        }}
      />

      {stage === "live" && (
        <div style={{ marginTop: 10, maxWidth: 320 }}>
          <button type="button" onClick={snap} style={btn}>
            Capture photo
          </button>
        </div>
      )}

      {stage === "done" && preview && (
        <div style={{ maxWidth: 320 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Your headshot" style={box} />
          <div style={{ marginTop: 10 }}>
            <button type="button" onClick={retake} style={btnGhost}>
              Retake
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
