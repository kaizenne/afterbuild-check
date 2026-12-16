import { QUESTIONS } from "@/lib/ownership";

export function Questions({ answers, onAnswer }) {
  return (
    <ol className="space-y-4">
      {QUESTIONS.map((q, i) => (
        <li key={q.id} className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-baseline gap-3">
            <span className="text-sm font-semibold text-teal-700">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{q.area}</div>
              <p className="mt-1 font-semibold text-slate-900">{q.text}</p>
              <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={q.text}>
                {q.options.map((o) => {
                  const selected = answers[q.id] === o.value;
                  return (
                    <button
                      key={o.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onAnswer(q.id, o.value)}
                      className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
                        selected
                          ? "border-teal-700 bg-teal-700 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:border-teal-600 hover:text-teal-800"
                      }`}
                    >
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
