/** Stops and starts the moving pictures (WCAG 2.2.2). */
export default function PauseButton({ paused, label, onClick }: { paused: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="hero-pause absolute bottom-4 right-4 z-10 flex h-11 w-11 items-center justify-center rounded-card border border-white/35 bg-night/50 text-white transition-colors hover:border-white hover:bg-night"
    >
      <span className="t-icon-swap" data-state={paused ? "b" : "a"} aria-hidden="true">
        <svg className="t-icon" data-icon="a" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <path d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z" />
        </svg>
        <svg className="t-icon" data-icon="b" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <path d="M4 2l10 6-10 6z" />
        </svg>
      </span>
    </button>
  );
}
