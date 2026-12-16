// The Afterbuild ownership questions and scoring (prototype v0.1).
// Each answer says who holds one of the keys. The score asks one thing:
// could the community remove its builder tomorrow and keep the tool running?

const HOLDER = [
  { value: "community", label: "The community group (two or more people can sign in)" },
  { value: "one", label: "One community member" },
  { value: "builder", label: "The person who built it" },
  { value: "vendor", label: "A company or account we don't control" },
  { value: "unknown", label: "Don't know" },
];

const YES_NO = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "unknown", label: "Don't know" },
];

export const QUESTIONS = [
  { id: "domain", area: "Web address", text: "Who controls the account for the web address (the domain)?", options: HOLDER },
  { id: "hosting", area: "Hosting", text: "Whose account is the app hosted in?", options: HOLDER },
  { id: "billing", area: "Billing", text: "Who pays the bills that keep it running (hosting, domain, AI credits)?", options: HOLDER },
  {
    id: "admins", area: "Admin access", text: "How many community members have full admin access?",
    options: [
      { value: "0", label: "None" },
      { value: "1", label: "One" },
      { value: "2", label: "Two" },
      { value: "3", label: "Three or more" },
      { value: "unknown", label: "Don't know" },
    ],
  },
  { id: "builderAccess", area: "Admin access", text: "Does the person who built it still have admin access?", options: YES_NO },
  { id: "rotated", area: "Passwords and keys", text: "Since the builder last worked on it, have the passwords and keys been changed?", options: YES_NO },
  { id: "backup", area: "Backups", text: "Has someone other than the builder backed up the data and restored it successfully?", options: YES_NO },
  { id: "code", area: "Code", text: "Is a copy of the code saved where the community can reach it, like a community GitHub account?", options: YES_NO },
  { id: "agreement", area: "Agreement", text: "Is there a written agreement naming who holds the tool and who takes over if someone leaves?", options: YES_NO },
];

const HOLDER_FIX = {
  domain: "Move the domain into an account the community controls, with at least two people able to sign in.",
  hosting: "Move the hosting into the community's account, or add two community stewards as owners.",
  billing: "Pay from a card or account the community controls, so one missed payment can't take the tool down.",
};

function holderScore(id, value, flags) {
  const area = QUESTIONS.find((q) => q.id === id).area;
  switch (value) {
    case "community":
      return 10;
    case "one":
      flags.push({ severity: "warning", area, title: `${area}: one person holds the key`, fix: "Add a second community member so no single person can lock everyone out." });
      return 5;
    case "builder":
      flags.push({ severity: "critical", area, title: `${area}: the builder holds the key`, fix: HOLDER_FIX[id] });
      return 0;
    case "vendor":
      flags.push({ severity: "warning", area, title: `${area}: held in an account you don't control`, fix: HOLDER_FIX[id] });
      return 3;
    case "unknown":
      flags.push({ severity: "warning", area, title: `${area}: nobody knows who holds it`, fix: `Find out who controls the ${area.toLowerCase()} and write it down. ${HOLDER_FIX[id]}` });
      return 0;
    default:
      return null;
  }
}

export function scoreAnswers(answers) {
  const flags = [];
  let earned = 0;
  let possible = 0;
  const add = (points) => {
    if (points === null || points === undefined) return;
    earned += points;
    possible += 10;
  };

  for (const id of ["domain", "hosting", "billing"]) add(holderScore(id, answers[id], flags));

  const admins = answers.admins;
  if (admins === "0") {
    flags.push({ severity: "critical", area: "Admin access", title: "No community member is an admin", fix: "Add at least two community members as full admins." });
    add(0);
  } else if (admins === "1") {
    flags.push({ severity: "warning", area: "Admin access", title: "Only one community member is an admin", fix: "Add a second community admin so one person leaving doesn't lock everyone out." });
    add(4);
  } else if (admins === "2") add(8);
  else if (admins === "3") add(10);
  else if (admins === "unknown") {
    flags.push({ severity: "warning", area: "Admin access", title: "Nobody knows who the admins are", fix: "List everyone with admin access and remove anyone who shouldn't have it." });
    add(0);
  }

  const yesNo = (id, good, badFlag, unknownFlag, badPoints = 0) => {
    const v = answers[id];
    if (v === good) add(10);
    else if (v === "unknown") {
      flags.push(unknownFlag);
      add(0);
    } else if (v) {
      flags.push(badFlag);
      add(badPoints);
    }
  };

  yesNo(
    "builderAccess", "no",
    { severity: "warning", area: "Admin access", title: "The builder can still change or switch off the app", fix: "Once the handover is done, remove the builder's admin access or change it to a helper role the stewards control." },
    { severity: "warning", area: "Admin access", title: "Nobody knows if the builder still has access", fix: "Check every admin list and find out." },
    3,
  );
  yesNo(
    "rotated", "yes",
    { severity: "critical", area: "Passwords and keys", title: "The builder still knows the passwords and keys", fix: "Change every password and key the builder knew, then check the old ones no longer work." },
    { severity: "warning", area: "Passwords and keys", title: "Nobody knows if the keys were changed", fix: "Change them now and write down when you did." },
    2,
  );
  yesNo(
    "backup", "yes",
    { severity: "critical", area: "Backups", title: "The community has never restored a backup", fix: "Have a community member back up the data and restore it once, so you know you can." },
    { severity: "warning", area: "Backups", title: "Nobody knows if backups work", fix: "Do one backup and one restore, and note the date." },
  );
  yesNo(
    "code", "yes",
    { severity: "warning", area: "Code", title: "The community has no copy of the code", fix: "Save a copy of the code in a GitHub account the community owns." },
    { severity: "warning", area: "Code", title: "Nobody knows where the code is", fix: "Find the code and save a copy in a community-owned account." },
  );
  yesNo(
    "agreement", "yes",
    { severity: "warning", area: "Agreement", title: "No written agreement on who holds the tool", fix: "Write a one-page agreement: who holds the tool, who maintains it, and what happens if someone leaves." },
    { severity: "warning", area: "Agreement", title: "Nobody knows if there's an agreement", fix: "Write one down. One page is enough." },
  );

  const answered = possible / 10;
  const score = possible ? Math.round((earned / possible) * 100) : null;
  return { score, answered, total: QUESTIONS.length, flags };
}

export function combinedVerdict(scan, answerScore) {
  const findings = scan?.findings || [];
  const critical = findings.filter((f) => f.severity === "critical").length;
  const warnings = findings.filter((f) => f.severity === "warning").length;
  const flagsCritical = answerScore?.flags.filter((f) => f.severity === "critical").length || 0;

  let score = answerScore?.score ?? null;
  if (score !== null) score = Math.max(0, Math.min(100, score - critical * 15 - warnings * 5));

  let verdict;
  if (score === null) {
    verdict = critical
      ? { key: "red", label: "Fix the red items first", line: "The scan found problems anyone on the internet could take advantage of." }
      : { key: "grey", label: "Scan done. Now answer the questions.", line: "The scan sees the app's public face. Who holds the keys only the community can answer." };
  } else if (score >= 80 && critical === 0 && flagsCritical === 0) {
    verdict = { key: "green", label: "Lockout-ready", line: "Your community could remove its builder tomorrow and keep this tool running." };
  } else if (score >= 50) {
    verdict = { key: "amber", label: "Partly in your hands", line: "Some keys are with the community, but a few gaps could still leave you locked out." };
  } else {
    verdict = { key: "red", label: "Builder-dependent", line: "If the builder walked away today, this tool would most likely go with them." };
  }
  return { score, verdict, critical, warnings };
}

export const LOCKOUT_STEPS = [
  "Two stewards sign in to the domain, hosting and billing accounts without the builder's help.",
  "They change every password and key the builder knew.",
  "They remove the builder's access, or turn it into a helper role they control.",
  "They restore yesterday's backup to a copy of the app.",
  "They check the app still works for its users, at the same address.",
];

export function buildReportText(scan, answerScore, combined, lockoutDone) {
  const lines = [];
  lines.push(`# Afterbuild Check report`);
  if (scan) lines.push(`App: ${scan.finalUrl || scan.url}`, `Checked: ${scan.checkedAt.slice(0, 16).replace("T", " ")} UTC`);
  lines.push("");
  lines.push(`Verdict: ${combined.verdict.label}${combined.score !== null ? ` (${combined.score}/100)` : ""}`);
  lines.push(combined.verdict.line, "");
  const fixes = [
    ...(scan?.findings || []).filter((f) => f.severity === "critical" || f.severity === "warning").map((f) => ({ ...f, from: "scan" })),
    ...(answerScore?.flags || []).map((f) => ({ ...f, from: "answers" })),
  ].sort((a, b) => (a.severity === "critical" ? -1 : 1) - (b.severity === "critical" ? -1 : 1));
  if (fixes.length) {
    lines.push("## Fix first");
    fixes.forEach((f, i) => lines.push(`${i + 1}. ${f.title}. ${f.fix || ""}`.trim()));
    lines.push("");
  }
  lines.push(`## Lockout Test: ${lockoutDone.filter(Boolean).length} of ${LOCKOUT_STEPS.length} steps done`);
  LOCKOUT_STEPS.forEach((s, i) => lines.push(`- [${lockoutDone[i] ? "x" : " "}] ${s}`));
  lines.push("", "Made with Afterbuild Check, a VibeCode Africa project. https://github.com/kaizenne/afterbuild");
  return lines.join("\n");
}
