export default function FoundingBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      title="Founding seller: one of the first sellers on Despariat"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 3,
        padding: compact ? "1px 6px" : "2px 8px",
        borderRadius: 999,
        fontSize: compact ? 11 : 12,
        fontWeight: 700,
        lineHeight: 1.4,
        whiteSpace: "nowrap",
        color: "#b45309",
        background: "rgba(245, 158, 11, 0.16)",
        flexShrink: 0,
      }}
    >
      ★ {compact ? "Founding" : "Founding Seller"}
    </span>
  );
}