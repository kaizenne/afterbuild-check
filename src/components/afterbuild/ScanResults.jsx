import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";

export const SEVERITY = {
  critical: { label: "Fix now", icon: ShieldAlert, card: "border-red-200 bg-red-50", badge: "bg-red-600 text-white", icon_c: "text-red-600" },
  warning: { label: "Worth fixing", icon: AlertTriangle, card: "border-amber-200 bg-amber-50", badge: "bg-amber-500 text-white", icon_c: "text-amber-600" },
  good: { label: "Good", icon: CheckCircle2, card: "border-emerald-200 bg-emerald-50", badge: "bg-emerald-600 text-white", icon_c: "text-emerald-600" },
  info: { label: "Good to know", icon: Info, card: "border-slate-200 bg-slate-50", badge: "bg-slate-600 text-white", icon_c: "text-slate-500" },
};

const ORDER = { critical: 0, warning: 1, info: 2, good: 3 };

function Fact({ label, value }) {
  if (!value) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 text-sm font-semibold text-slate-900 break-words">{value}</div>
    </div>
  );
}

export function FindingCard({ finding }) {
  const s = SEVERITY[finding.severity] || SEVERITY.info;
  const Icon = s.icon;
  return (
    <div className={`rounded-2xl border p-4 ${s.card}`}>
      <div className="flex items-start gap-3">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${s.icon_c}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${s.badge}`}>{s.label}</span>
            <span className="text-xs font-medium text-slate-500">{finding.area}</span>
          </div>
          <p className="mt-1.5 font-semibold text-slate-900">{finding.title}</p>
          {finding.detail && <p className="mt-1 text-sm text-slate-700 break-words">{finding.detail}</p>}
          {finding.fix && finding.severity !== "good" && (
            <p className="mt-2 text-sm text-slate-900">
              <span className="font-semibold">What to do: </span>
              {finding.fix}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function ScanResults({ scan }) {
  const findings = [...scan.findings].sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);
  const d = scan.domain;
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Fact label="Checked" value={scan.finalUrl || scan.url} />
        <Fact label="Runs on" value={scan.platform?.name || (scan.reachable ? "Not detected" : null)} />
        <Fact label="Domain registrar" value={d ? d.registrar || "Not published" : scan.platform?.ownsAddress ? `${scan.platform.name}'s address` : null} />
        <Fact label="Code read" value={scan.reachable ? `Page + ${scan.scriptsScanned} scripts, ${Math.round(scan.bytesScanned / 1024)} KB` : null} />
      </div>
      <div className="space-y-3">
        {findings.map((f, i) => (
          <FindingCard key={`${f.area}-${i}`} finding={f} />
        ))}
      </div>
    </div>
  );
}
