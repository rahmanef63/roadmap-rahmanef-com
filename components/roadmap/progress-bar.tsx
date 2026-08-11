// Percent-done bar, used by the board header and the /me dashboard. A div with
// role="progressbar" rather than <progress>: the native element can't be styled
// consistently across browsers, and the ARIA roles are the same either way.
export function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 w-full overflow-hidden rounded-full bg-card-hover"
    >
      <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${value}%` }} />
    </div>
  );
}
