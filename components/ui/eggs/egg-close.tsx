/**
 * The small ✕ in the corner of an Easter egg's card or bubble. Its hit area is
 * bigger than the circle, so it's easy to tap on a phone. Escape and tapping
 * anywhere else close the egg too.
 */
export function EggClose({ label, close, className = "-top-2.5 -right-2.5" }: { label: string; close: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      data-egg-popup=""
      onClick={(e) => {
        e.stopPropagation();
        close();
      }}
      className={`pointer-events-auto absolute grid size-6 place-items-center rounded-full border border-line bg-surface-raised text-xs leading-none text-ink-muted shadow transition-transform after:absolute after:-inset-2.5 after:content-[''] hover:scale-110 hover:text-ink active:scale-95 motion-reduce:transition-none ${className}`}
    >
      <span aria-hidden="true">✕</span>
    </button>
  );
}
