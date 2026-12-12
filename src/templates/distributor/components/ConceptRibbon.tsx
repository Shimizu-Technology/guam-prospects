export function ConceptRibbon({ businessName }: { businessName: string }) {
  return (
    <div
      role="note"
      aria-label="Concept preview notice"
      className="bg-ink px-4 pb-1.5 text-center text-[11.5px] leading-snug text-white/85"
      style={{ paddingTop: "max(0.375rem, env(safe-area-inset-top))" }}
    >
      <p className="mx-auto max-w-4xl font-mono tracking-[0.02em]">
        <span className="mr-2 inline-block h-1.5 w-1.5 -translate-y-px rounded-full bg-accent align-middle" aria-hidden="true" />
        Concept by <strong className="font-medium text-white">Shimizu Technology</strong>, not the official {businessName} site.
      </p>
    </div>
  );
}
