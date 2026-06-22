// src/components/LoadingScreen.tsx
export function LoadingScreen({ label }: { label?: string }) {
    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-neutral-950">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-neutral-700 border-t-amber-400" />
            {label && <p className="text-sm text-neutral-400">{label}</p>}
        </div>
    );
}