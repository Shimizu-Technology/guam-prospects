import { useEffect } from "react";
import { ArrowUpRight, Lock } from "lucide-react";

/**
 * Minimal root page at `/`.
 * Intentionally does NOT list or link to any business concepts; concept links
 * are shared privately with each organization.
 */
export function ShimizuLanding() {
  useEffect(() => {
    document.title = "Concept Previews · Shimizu Technology";
  }, []);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#f6f8fb] text-slate-900">
      <div
        role="note"
        className="border-b border-slate-800 bg-slate-950 px-4 py-2 text-center text-xs text-slate-200"
        style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}
      >
        Private concept previews by <strong className="font-semibold text-white">Shimizu Technology</strong> · Not indexed by search engines
      </div>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 py-16">
        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xs sm:p-9">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>

          <p className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-500">
            Shimizu Technology · Guam
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Private concept previews
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            This host serves working web concepts built by Shimizu Technology. Concepts are not
            listed publicly—use the direct link shared with you to open a preview.
          </p>

          <div className="mt-6 border-t border-slate-200 pt-5">
            <a
              href="https://shimizu-technology.com"
              target="_blank"
              rel="noopener noreferrer"
              className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <span>Visit shimizu-technology.com</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
