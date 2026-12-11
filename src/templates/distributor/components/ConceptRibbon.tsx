export function ConceptRibbon({ businessName }: { businessName: string }) {
  return (
    <div
      role="note"
      aria-label="Concept preview notice"
      className="border-b border-white/15 bg-[var(--dist-navy-dark)] px-4 py-2 text-center text-xs leading-snug text-white/90"
      style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}
    >
      <p className="mx-auto max-w-4xl">
        <span
          className="mr-1.5 inline-block h-1.5 w-1.5 -translate-y-[1px] rounded-full bg-[var(--dist-accent)] align-middle"
          aria-hidden="true"
        />
        Concept by <strong className="font-semibold text-white">Shimizu Technology</strong>, not the
        official {businessName} site.
      </p>
    </div>
  );
}
