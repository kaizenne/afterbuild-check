import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Github, Loader2, Lock, ScanSearch, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { scanApp } from "@/lib/server-fns";
import { LOCKOUT_STEPS, QUESTIONS, buildReportText, combinedVerdict, scoreAnswers } from "@/lib/ownership";
import { ScanResults } from "@/components/afterbuild/ScanResults";
import { Questions } from "@/components/afterbuild/Questions";
import { Verdict } from "@/components/afterbuild/Verdict";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Afterbuild Check: who holds the keys to your community's app?" },
      { name: "description", content: "A free, open-source check that shows whether a community could keep its AI-built tool running if the builder walked away." },
    ],
  }),
  component: HomePage,
});

function Step({ n, title, children }) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-slate-50/60 p-5 sm:p-8">
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-sm font-bold text-white">{n}</span>
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">{title}</h2>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function HomePage() {
  const scan = useServerFn(scanApp);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [answers, setAnswers] = useState({});
  const [lockoutDone, setLockoutDone] = useState(() => LOCKOUT_STEPS.map(() => false));

  const run = async (e) => {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await scan({ data: { url: url.trim() } });
      if (res.ok) setResult(res.result);
      else setError(res.error);
    } catch {
      setError("The check couldn't finish. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  };

  const answerScore = useMemo(() => {
    const s = scoreAnswers(answers);
    return s.answered ? s : null;
  }, [answers]);
  const combined = useMemo(() => combinedVerdict(result, answerScore), [result, answerScore]);
  const reportText = useMemo(
    () => buildReportText(result, answerScore, combined, lockoutDone),
    [result, answerScore, combined, lockoutDone],
  );
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-slate-100">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2 font-bold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
            Afterbuild Check
          </div>
          <a
            href="https://github.com/kaizenne/afterbuild"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-800"
          >
            <Github className="h-4 w-4" aria-hidden="true" /> Open source
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-20">
        <section className="py-14 sm:py-20">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            A VibeCode Africa project · Prototype v0.1
          </div>
          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            Who holds the keys to your community's app?
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-600">
            AI lets anyone build a tool for their community in a weekend. Then the builder moves on, and nobody can fix it, pay for it or even sign in.
            Afterbuild Check shows whether your community could keep its tool running without the person who built it.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              { icon: ScanSearch, t: "We scan the app", d: "Hosting, web address, leaked keys, encryption. Only what any visitor can see." },
              { icon: Users, t: "You answer 9 questions", d: "Who holds the domain, the hosting, the bills and the admin keys." },
              { icon: Lock, t: "You get one verdict", d: "Lockout-ready, partly in your hands, or builder-dependent. Plus what to fix first." },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="rounded-2xl border border-slate-200 p-4">
                <Icon className="h-5 w-5 text-teal-700" aria-hidden="true" />
                <div className="mt-2 font-semibold">{t}</div>
                <div className="mt-1 text-sm text-slate-600">{d}</div>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-6">
          <Step n="1" title="Scan the app">
            <form onSubmit={run} className="flex flex-col gap-3 sm:flex-row">
              <label htmlFor="app-url" className="sr-only">
                The app's web address
              </label>
              <input
                id="app-url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="myapp.base44.app or yourcommunity.org"
                maxLength={300}
                className="h-12 flex-1 rounded-full border border-slate-300 bg-white px-5 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
              />
              <button
                type="submit"
                disabled={loading || !url.trim()}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-teal-700 px-6 font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                {loading ? "Checking…" : "Check the app"}
              </button>
            </form>
            <p className="mt-3 text-sm text-slate-500">
              We read only what any visitor's browser downloads, plus public domain records. We never sign in, never touch your data, and we don't store anything.
            </p>
            {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            {result && (
              <div className="mt-6">
                <ScanResults scan={result} />
              </div>
            )}
          </Step>

          <Step n="2" title="Answer what only your community knows">
            <p className="-mt-2 mb-5 text-sm text-slate-600">
              {answeredCount} of {QUESTIONS.length} answered. Be honest: "Don't know" is a useful answer, because it shows where the gaps are.
            </p>
            <Questions answers={answers} onAnswer={(id, value) => setAnswers((a) => ({ ...a, [id]: value }))} />
          </Step>

          {(result || answerScore) && (
            <Step n="3" title="Your verdict">
              <Verdict
                scan={result}
                answerScore={answerScore}
                combined={combined}
                lockoutDone={lockoutDone}
                onToggleStep={(i) => setLockoutDone((d) => d.map((v, j) => (j === i ? !v : v)))}
                reportText={reportText}
              />
            </Step>
          )}
        </div>
      </main>

      <footer className="border-t border-slate-100">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>Afterbuild: software that outlives its builder. By Lola Adey, VibeCode Africa.</span>
          <a href="https://github.com/kaizenne/afterbuild" target="_blank" rel="noreferrer" className="hover:text-teal-800">
            Code and standard on GitHub (MPL-2.0)
          </a>
        </div>
      </footer>
    </div>
  );
}
