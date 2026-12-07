import React from "react";

const VARIANT_HOVER = {
  view: { color: "#60a5fa", borderColor: "#60a5fa" },
  print: { color: "#34d399", borderColor: "#34d399" },
  edit: { color: "#fbbf24", borderColor: "#fbbf24" },
  delete: { color: "#f87171", borderColor: "#ef4444" },
  whatsapp: { color: "#25D366", borderColor: "#25D366" },
  payment: { color: "#34d399", borderColor: "#34d399" },
  restore: { color: "#38bdf8", borderColor: "#38bdf8" },
  save: { color: "#34d399", borderColor: "#34d399" },
  cancel: { color: "#f87171", borderColor: "#ef4444" },
  manage: { color: "#a78bfa", borderColor: "#a78bfa" },
  followup: { color: "#fbbf24", borderColor: "#fbbf24" },
  visit: { color: "#34d399", borderColor: "#34d399" },
  complete: { color: "#34d399", borderColor: "#34d399" },
  default: { color: "#60a5fa", borderColor: "#60a5fa" },
};

const BASE_BUTTON_STYLE = {
  width: "32px",
  height: "32px",
  borderRadius: "6px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  border: "1px solid #334155",
  background: "#0f172a",
  color: "#cbd5e1",
  cursor: "pointer",
  transition: "all 0.15s ease",
  padding: 0,
  flexShrink: 0,
};

/**
 * Centered container for uniform row action icon buttons.
 */
export function ActionGroup({ children, style }) {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "6px",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/**
 * Uniform 32x32 dark-outlined icon action button matching EmployeeBill / ServiceBillView.
 */
export function ActionButton({
  variant = "default",
  onClick,
  title,
  disabled = false,
  loading = false,
  type = "button",
  style,
  children,
}) {
  const hover = VARIANT_HOVER[variant] || VARIANT_HOVER.default;
  const baseColor = style?.color || BASE_BUTTON_STYLE.color;
  const baseBorder = style?.borderColor || "#334155";
  const isBlocked = disabled || loading;

  return (
    <button
      type={type}
      title={title}
      disabled={isBlocked}
      onClick={onClick}
      style={{
        ...BASE_BUTTON_STYLE,
        opacity: isBlocked ? 0.6 : 1,
        cursor: loading ? "wait" : disabled ? "not-allowed" : "pointer",
        ...style,
      }}
      onMouseEnter={(e) => {
        if (!isBlocked) {
          e.currentTarget.style.color = hover.color;
          e.currentTarget.style.borderColor = hover.borderColor;
        }
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.color = baseColor;
        e.currentTarget.style.borderColor = baseBorder;
      }}
    >
      {children}
    </button>
  );
}
