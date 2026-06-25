import type { CSSProperties } from "react";
import { useState } from "react";

export function ButtonWithIcon({ onClick, type }: { onClick: () => void; type: "close" | "expand" }) {
    const [hoveredBtn, setHoveredBtn] = useState<boolean>(false);
    const ctrlBtn = (): CSSProperties => ({
        padding: 8,
        background: hoveredBtn ? "var(--nx-surface)" : "transparent",
        border: "none",
        borderRadius: 8,
        color: "var(--nx-text-muted)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        transition: "background 0.15s",
    });

    const current = () => {
        switch (type) {
            case "close":
                return (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                )
            case "expand":
                return (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                    </svg>
                )
        }
    }

    return (
        <button
            onClick={onClick}
            onMouseEnter={() => setHoveredBtn(true)}
            onMouseLeave={() => setHoveredBtn(false)}
            style={ctrlBtn()}
        >
            {current()}
        </button>
    )
}