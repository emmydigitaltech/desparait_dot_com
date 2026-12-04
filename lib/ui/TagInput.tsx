"use client";

import { useState } from "react";

export function cleanTags(raw: string): string[] {
  return raw
    .toLowerCase()
    .split(/[\s,]+/)
    .map((t) => t.replace(/[^a-z0-9-]/g, "").slice(0, 30))
    .filter(Boolean);
}

export default function TagInput({
  tags,
  setTags,
  max = 15,
  suggestions = [],
}: {
  tags: string[];
  setTags: (t: string[]) => void;
  max?: number;
  suggestions?: string[];
}) {
  const [text, setText] = useState("");

  function add(raw: string) {
    const next = Array.from(new Set([...tags, ...cleanTags(raw)])).slice(0, max);
    setTags(next);
    setText("");
  }

  const full = tags.length >= max;
  const chips = suggestions.filter((s) => !tags.includes(s)).slice(0, 6);

  return (
    <div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 6,
          padding: 8,
          borderRadius: 10,
          border: "1px solid var(--dp-line)",
          background: "var(--dp-soft)",
        }}
      >
        {tags.map((t) => (
          <span
            key={t}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 6px 4px 10px",
              borderRadius: 999,
              background: "#ffd814",
              color: "#111",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            #{t}
            <button
              type="button"
              aria-label={`Remove ${t}`}
              onClick={() => setTags(tags.filter((x) => x !== t))}
              style={{
                width: 18,
                height: 18,
                borderRadius: "50%",
                border: 0,
                background: "rgba(0,0,0,.2)",
                color: "#111",
                cursor: "pointer",
                lineHeight: "18px",
                padding: 0,
              }}
            >
              &times;
            </button>
          </span>
        ))}
        <input
          value={text}
          disabled={full}
          placeholder={full ? "Tag limit reached" : tags.length ? "Add another" : "e.g. iphone, apple, 128gb"}
          onChange={(e) => {
            const v = e.target.value;
            if (/[,\s]$/.test(v)) add(v);
            else setText(v);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(text);
            } else if (e.key === "Backspace" && !text) {
              setTags(tags.slice(0, -1));
            }
          }}
          onBlur={() => text && add(text)}
          style={{
            flex: 1,
            minWidth: 120,
            border: 0,
            outline: "none",
            background: "transparent",
            color: "var(--dp-fg)",
            padding: 4,
          }}
        />
      </div>

      {chips.length > 0 && !full && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
          <span style={{ fontSize: 12, opacity: 0.7, alignSelf: "center" }}>Suggested:</span>
          {chips.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              style={{
                padding: "3px 10px",
                borderRadius: 999,
                border: "1px dashed var(--dp-line)",
                background: "transparent",
                color: "var(--dp-fg)",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              + {s}
            </button>
          ))}
        </div>
      )}

      <p className="dp-sell-hint">
        Words buyers might search for. Press Enter, comma or space after each. {tags.length}/{max}
      </p>
    </div>
  );
}
