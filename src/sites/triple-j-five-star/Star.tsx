/** A plain five-point star in our own drawing. Their regional mark stays out. */
export function Star({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 96" aria-hidden="true" focusable="false">
      <path d="M50 0 62 36.5 100 36.7 69.4 59.4 81 96 50 73.6 19 96 30.6 59.4 0 36.7 38 36.5z" fill="currentColor" />
    </svg>
  );
}
