// src/components/LoadingScreen.tsx
export function LoadingScreen({ label }: { label?: string }) {
    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-app">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-accent" />
            {label && <p className="text-sm text-fg-muted">{label}</p>}
        </div>
    );
}