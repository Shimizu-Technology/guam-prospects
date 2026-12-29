import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <div className="preview-missing flex min-h-[var(--screen-h)] flex-col items-center justify-center bg-[#f6f8fb] px-5 text-center text-slate-900">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">404</p>
      <h1 className="mt-2 text-2xl font-extrabold text-slate-950">Preview not found</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-600">
        Check the direct preview link shared with you, or return to the main page.
      </p>
      <Link
        to="/"
        className="pressable mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
      >
        Back to home
      </Link>
    </div>
  );
}
