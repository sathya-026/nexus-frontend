import { Button } from "./Button";
import { useTheme, type ThemePreference } from "../../theme/theme";
import { cn } from "./cn";

const OPTIONS: ReadonlyArray<{ value: ThemePreference; label: string; icon: string }> = [
  { value: "light", label: "Light theme", icon: "ti-sun" },
  { value: "dark", label: "Dark theme", icon: "ti-moon" },
  { value: "system", label: "System theme", icon: "ti-device-desktop" },
];

export function ThemeToggle() {
  const { preference, setPreference } = useTheme();

  return (
    <div role="group" aria-label="Theme" className="flex gap-1 rounded-lg bg-fill p-1">
      {OPTIONS.map(({ value, label, icon }) => (
        <Button variant="unstyled" size="none"
          key={value}
          type="button"
          onClick={() => setPreference(value)}
          aria-label={label}
          aria-pressed={preference === value}
          title={label}
          className={cn(
            "flex-1 rounded-md py-1 text-sm transition-colors",
            preference === value ? "bg-surface text-accent-fg shadow-sm" : "text-fg-muted hover:text-fg",
          )}
        >
          <i className={`ti ${icon}`} aria-hidden="true" />
        </Button>
      ))}
    </div>
  );
}
