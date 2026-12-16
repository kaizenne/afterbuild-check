import { Check, Copy, KeyRound } from "lucide-react";
import { useState } from "react";
import { LOCKOUT_STEPS } from "@/lib/ownership";
import { FindingCard } from "@/components/afterbuild/ScanResults";

const TONE = {
  green: "from-emerald-600 to-teal-700",
  amber: "from-amber-500 to-orange-600",
  red: "from-red-600 to-rose-700",
  grey: "from-slate-600 to-slate-800",
};

export function Verdict({ scan, answerScore, combined, lockoutDone, onToggleStep, reportText }) {
  const [copied, setCopied] = useState(false);
  const fixes = [
    ...(scan?.findings || []).filter((f) => f.severity === "critical" || f.severity === "warning"),
    ...(answerScore?.flags || []).map((f) => ({ ...f, detail: null })),
  ].sort((a, b) => (a.severity === "critical" ? 0 : 1) - (b.severity === "critical" ? 0 : 1));
  const stepsDone = lockoutDone.filter(Boolean).length;
  const passed = stepsDone === LOCKOUT_STEPS.length;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className={`rounded-3xl bg-gradient-to-br p-6 text-white shadow-lg sm:p-8 ${TONE[combined.verdict.key]}`}>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-medium uppercase tracking-wide text-white/80">Verdict</div>
            <div className="mt-1 text-3xl font-bold">{combined.verdict.label}</div>
            <p className="mt-2 max-w-xl text-white/90">{combined.verdict.line}</p>
          </div>
          {combined.score !== null && (
            <div className="flex h-28 w-28 shrink-0 flex-col items-center justify-center rounded-full border-4 border-white/40 bg-white/10">
              <span className="text-4xl font-bold">{combined.score}</span>
              <span className="text-xs text-white/80">out of 100</span>
            </div>
          )}
        </div>
        {answerScore && answerScore.answered < answerScore.total && (
          <p className="mt-4 text-sm text-white/85">
            Based on {answerScore.answered} of {answerScore.total} questions. Answer the rest for a full score.
          </p>
        )}
      </div>

      {fixes.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Fix first</h3>
          <div className="mt-3 space-y-3">
            {fixes.map((f, i) => (
              <FindingCard key={`fix-${i}`} finding={f} />
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-teal-700" aria-hidden="true" />
          <h3 className="text-lg font-semibold text-slate-900">The Lockout Test</h3>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          The real proof of ownership: can the community lock the builder out and keep the app running? Do it with two stewards, then tick each step.
        </p>
        <ul className="mt-4 space-y-2">
          {LOCKOUT_STEPS.map((step, i) => (
            <li key={step}>
              <button
                type="button"
                onClick={() => onToggleStep(i)}
                className="flex w-full items-start gap-3 rounded-xl px-2 py-2 text-left hover:bg-slate-50"
                aria-pressed={!!lockoutDone[i]}
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                    lockoutDone[i] ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white"
                  }`}
                >
                  {lockoutDone[i] && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </span>
                <span className="text-sm text-slate-800">{step}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className={`mt-3 text-sm font-semibold ${passed ? "text-emerald-700" : "text-slate-500"}`}>
          {passed ? "Lockout Test passed. This tool now belongs to its community." : `${stepsDone} of ${LOCKOUT_STEPS.length} steps done`}
        </p>
      </div>

      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:border-teal-700 hover:text-teal-800"
      >
        {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
        {copied ? "Report copied" : "Copy the report to share with your community"}
      </button>
    </div>
  );
}
