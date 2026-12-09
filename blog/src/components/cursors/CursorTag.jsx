/** A pointer with a pill name tag beside it, in one colour. */
export function CursorTag({ color, label }) {
  return (
    <span className="relative inline-block">
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="drop-shadow-[0_1px_1px_rgb(0_0_0/0.25)]">
        <path d="M1.5 1.2 14 6.2 8.6 8 6.6 13.6 1.5 1.2Z" fill={color} stroke="white" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
      {label && (
        <span
          className="absolute top-3.5 left-3.5 rounded-full rounded-tl-[3px] px-2 py-0.5 text-[0.75rem] leading-tight font-medium whitespace-nowrap text-white shadow-[0_2px_6px_-1px_rgb(0_0_0/0.25)]"
          style={{ backgroundColor: color }}
        >
          {label}
        </span>
      )}
    </span>
  );
}
