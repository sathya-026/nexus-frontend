import type { ReactNode } from "react";

interface Props {
  expired:      boolean;
  accessType:   "public" | "private" | undefined;
  primaryColor: string;
  onReset:      () => void;
  // Only meaningful for private agents — public has no re-auth step to resume.
  onContinue?:  () => void;
  children:     ReactNode; // the still-mounted ChatPanel, untouched underneath
}

// Wraps ChatPanel from the outside — never reaches inside it. Renders the
// panel exactly as given, then layers a blurred backdrop + action card on
// top only when expired. ChatPanel has no idea this exists.
export function SessionExpiredOverlay({
  expired,
  accessType,
  primaryColor,
  onReset,
  onContinue,
  children,
}: Props) {
  const isPrivate = accessType === "private";

  return (
    <div style={{
      position: "relative",
      height: "100%",
      width: "100%",
      display: "flex",
      flexDirection: "column",
    }}>
      {children}

      {expired && (
        <div style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
          background: "rgba(0, 0, 0, 0.45)",
          backdropFilter: "blur(6px)",
          WebkitBackdropFilter: "blur(6px)",
          zIndex: 20,
          animation: "nexusFadeUp 0.2s ease", // keyframe already defined in ChatPanel's <style>
        }}>
          <div style={{
            width: "100%",
            maxWidth: 270,
            padding: "24px 20px",
            borderRadius: 16,
            background: "var(--nx-bg)",
            border: "1px solid var(--nx-border)",
            boxShadow: "0 12px 32px rgba(0,0,0,0.25)",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}>
            {/* Icon */}
            <div style={{
              width: 44, height: 44,
              borderRadius: 12,
              background: "var(--nx-surface)",
              border: "1px solid var(--nx-border)",
              display: "flex", alignItems: "center", justifyContent: "center",
              marginBottom: 16,
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                stroke="var(--nx-text-muted)" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 3" />
              </svg>
            </div>

            <h3 style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 600, color: "var(--nx-text)" }}>
              Session expired
            </h3>

            <p style={{ margin: "0 0 20px", fontSize: 13, lineHeight: 1.6, color: "var(--nx-text-muted)" }}>
              {isPrivate
                ? "Your verification has expired. Pick how you'd like to continue."
                : "Your session timed out. Reset it to keep chatting."}
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, width: "100%" }}>
              {isPrivate && onContinue && (
                <button
                  onClick={onContinue}
                  style={{
                    width: "100%", padding: "10px 0",
                    borderRadius: 10,
                    border: "1px solid var(--nx-border)",
                    background: "transparent",
                    color: "var(--nx-text)",
                    fontSize: 13, fontWeight: 600,
                    cursor: "pointer", fontFamily: "inherit",
                  }}
                >
                  Continue this conversation
                </button>
              )}

              <button
                onClick={onReset}
                style={{
                  width: "100%", padding: "10px 0",
                  borderRadius: 10,
                  border: "none",
                  background: primaryColor,
                  color: "#fff",
                  fontSize: 13, fontWeight: 600,
                  cursor: "pointer", fontFamily: "inherit",
                }}
              >
                Reset session
              </button>
            </div>

            {isPrivate && (
              <p style={{ margin: "14px 0 0", fontSize: 11, color: "var(--nx-text-muted)", opacity: 0.7 }}>
                Continue keeps this conversation. Reset starts a new one.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}