"use client";

import { useEffect, useState } from "react";
import "./Countdown.css";

const pad = (n: number) => String(n).padStart(2, "0");

export default function Countdown({
  until,
  label = "Marketplace opens in",
  className = "",
}: {
  until: number;
  label?: string;
  className?: string;
}) {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    let counting = false;
    let reloading = false;
    const tick = () => {
      const d = until - Date.now();
      if (d > 0) counting = true;
      setLeft(Math.max(0, d));
      // Counted down to zero while open: reload so the lock lifts
      if (d <= 0 && counting && !reloading) {
        reloading = true;
        setTimeout(() => window.location.reload(), 2000);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [until]);

  if (left !== null && left <= 0) return null;

  const s = left === null ? null : Math.floor(left / 1000);
  const parts: [string, string][] = [
    ["Days", s === null ? "--" : pad(Math.floor(s / 86400))],
    ["Hours", s === null ? "--" : pad(Math.floor((s % 86400) / 3600))],
    ["Min", s === null ? "--" : pad(Math.floor((s % 3600) / 60))],
    ["Sec", s === null ? "--" : pad(s % 60)],
  ];

  return (
    <div className={`dp-cd ${className}`} role="timer" aria-label={label}>
      <p className="dp-cd-label">{label}</p>
      <div className="dp-cd-row">
        {parts.map(([unit, val]) => (
          <div key={unit} className="dp-cd-box">
            <span className="dp-cd-num">{val}</span>
            <span className="dp-cd-unit">{unit}</span>
          </div>
        ))}
      </div>
    </div>
  );
}