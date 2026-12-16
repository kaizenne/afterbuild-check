// Afterbuild Check: passive checks on a public web app.
// It reads only what any visitor's browser already downloads (the page and its scripts),
// plus public domain records (RDAP) and public DNS. It never signs in, never sends data
// to the app, and never touches the app's database.

const UA = "AfterbuildCheck/0.1 (community ownership check; https://github.com/kaizenne/afterbuild)";
const TIMEOUT_MS = 10000;
const MAX_HTML_BYTES = 1_500_000;
const MAX_SCRIPT_BYTES = 3_000_000;
const MAX_SCRIPTS = 8;

const PLATFORMS = [
  { name: "Base44", hosts: ["base44.app", "base44.com"], markers: [/app\.base44\.com/i, /base44\.app/i, /@base44\//i, /\/api\/apps\/[a-f0-9]{24}/i] },
  { name: "Lovable", hosts: ["lovable.app", "lovableproject.com"], markers: [/lovable\.(app|dev)/i, /gptengineer/i, /lovable-tagger/i] },
  { name: "Replit", hosts: ["replit.app", "repl.co", "replit.dev"], markers: [/replit\.com\/public/i] },
  { name: "Bolt", hosts: ["bolt.host", "bolt.new"], markers: [] },
  { name: "Vercel", hosts: ["vercel.app"], headers: ["x-vercel-id"] },
  { name: "Netlify", hosts: ["netlify.app"], headers: ["x-nf-request-id"] },
  { name: "GitHub Pages", hosts: ["github.io"] },
  { name: "Firebase", hosts: ["web.app", "firebaseapp.com"] },
  { name: "Render", hosts: ["onrender.com"] },
  { name: "Bubble", hosts: ["bubbleapps.io"] },
  { name: "Glide", hosts: ["glideapp.io", "glide.page"] },
  { name: "Wix", hosts: ["wixsite.com"], headers: ["x-wix-request-id"] },
  { name: "Squarespace", hosts: ["squarespace.com"] },
];

const DNS_PROVIDERS = [
  [/cloudflare\.com$/i, "Cloudflare"],
  [/domaincontrol\.com$/i, "GoDaddy"],
  [/registrar-servers\.com$/i, "Namecheap"],
  [/awsdns/i, "Amazon Route 53"],
  [/(googledomains\.com|google\.com)$/i, "Google"],
  [/vercel-dns\.com$/i, "Vercel"],
  [/nsone\.net$/i, "NS1 (often Netlify)"],
  [/digitalocean\.com$/i, "DigitalOcean"],
  [/wixdns\.net$/i, "Wix"],
  [/squarespacedns\.com$/i, "Squarespace"],
  [/(dns-parking\.com|hostinger)/i, "Hostinger"],
  [/azure-dns/i, "Microsoft Azure"],
];

const SECOND_LEVEL = new Set(["co", "com", "org", "net", "gov", "edu", "ac", "sch", "mil", "ltd", "plc", "name", "info", "mobi", "or", "ne", "go"]);

// Secret patterns. Severity says what a stranger could do with it.
const SECRET_PATTERNS = [
  { id: "private-key", label: "A private key", severity: "critical", re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g,
    fix: "Remove the private key from the app's code today and replace it with a new one kept only on the server." },
  { id: "anthropic", label: "An Anthropic (Claude) API key", severity: "critical", re: /(?<![A-Za-z0-9])sk-ant-[A-Za-z0-9_-]{20,}/g,
    fix: "Delete this key in the Anthropic console, make a new one, and keep it in the app's server-side secrets, never in the page." },
  { id: "openai", label: "An OpenAI API key", severity: "critical", re: /(?<![A-Za-z0-9])sk-(?!ant-)(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,}/g,
    fix: "Delete this key in the OpenAI dashboard, make a new one, and keep it in the app's server-side secrets, never in the page." },
  { id: "stripe-secret", label: "A Stripe secret key", severity: "critical", re: /(?<![A-Za-z0-9])(?:sk|rk)_live_[A-Za-z0-9]{16,}/g,
    fix: "Roll this key in Stripe right away. Anyone holding it can move money from your account." },
  { id: "aws", label: "An Amazon Web Services access key", severity: "critical", re: /(?<![A-Z0-9])AKIA[0-9A-Z]{16}(?![A-Z0-9])/g,
    fix: "Deactivate this key in AWS and create a new one that lives only on the server." },
  { id: "github", label: "A GitHub token", severity: "critical", re: /(?<![A-Za-z0-9])gh[pousr]_[A-Za-z0-9]{36,}/g,
    fix: "Revoke this token in GitHub settings and make a new one with only the access it needs." },
  { id: "google", label: "A Google API key", severity: "warning", re: /(?<![A-Za-z0-9])AIza[0-9A-Za-z_-]{35}(?![A-Za-z0-9_-])/g,
    fix: "Google keys are sometimes meant to be public (for example Firebase or Maps). Check in Google Cloud that this one is restricted to your site and to the services it needs." },
];

const JWT_RE = /(?<![A-Za-z0-9_-])eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g;
const SUPABASE_URL_RE = /https:\/\/([a-z0-9]{20})\.supabase\.co/gi;

function withTimeout(ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, done: () => clearTimeout(timer) };
}

async function fetchText(url, maxBytes, init = {}) {
  const t = withTimeout(TIMEOUT_MS);
  try {
    const res = await fetch(url, { redirect: "follow", ...init, signal: t.signal, headers: { "User-Agent": UA, ...(init.headers || {}) } });
    const reader = res.body?.getReader();
    let received = 0;
    const chunks = [];
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        chunks.push(value);
        if (received >= maxBytes) {
          await reader.cancel();
          break;
        }
      }
    }
    const merged = new Uint8Array(Math.min(received, maxBytes));
    let offset = 0;
    for (const c of chunks) {
      const slice = c.subarray(0, Math.max(0, merged.length - offset));
      merged.set(slice, offset);
      offset += slice.length;
      if (offset >= merged.length) break;
    }
    return { res, text: new TextDecoder().decode(merged), bytes: merged.length };
  } finally {
    t.done();
  }
}

async function fetchJson(url) {
  const t = withTimeout(TIMEOUT_MS);
  try {
    const res = await fetch(url, { redirect: "follow", signal: t.signal, headers: { "User-Agent": UA, Accept: "application/rdap+json, application/json" } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    t.done();
  }
}

export function normalizeUrl(input) {
  let raw = String(input || "").trim();
  if (!raw) throw new Error("Enter the app's web address.");
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("That doesn't look like a web address.");
  }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only http and https addresses can be checked.");
  const host = url.hostname.toLowerCase();
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":") || host.startsWith("[");
  if (isIp || !host.includes(".") || host === "localhost" || /\.(local|internal|localhost|lan|home|corp)$/.test(host)) {
    throw new Error("Enter a public web address, like myapp.base44.app or mycommunity.org.");
  }
  url.hash = "";
  return url;
}

function registrableDomain(host) {
  const parts = host.split(".");
  if (parts.length <= 2) return host;
  const tld = parts[parts.length - 1];
  const sld = parts[parts.length - 2];
  if (tld.length === 2 && SECOND_LEVEL.has(sld)) return parts.slice(-3).join(".");
  return parts.slice(-2).join(".");
}

function matchesHost(host, suffix) {
  return host === suffix || host.endsWith(`.${suffix}`);
}

function detectPlatform(host, headers, html) {
  for (const p of PLATFORMS) {
    if (p.hosts?.some((h) => matchesHost(host, h))) return { name: p.name, ownsAddress: true, how: "address" };
  }
  for (const p of PLATFORMS) {
    if (p.headers?.some((h) => headers.get(h))) return { name: p.name, ownsAddress: false, how: "headers" };
  }
  for (const p of PLATFORMS) {
    if (p.markers?.some((re) => re.test(html))) return { name: p.name, ownsAddress: false, how: "page" };
  }
  const server = headers.get("server");
  if (server && /cloudflare/i.test(server)) return { name: "Cloudflare (in front of an unknown host)", ownsAddress: false, how: "headers" };
  return null;
}

function dnsProviderFor(nameservers) {
  for (const ns of nameservers) {
    const clean = ns.replace(/\.$/, "");
    for (const [re, name] of DNS_PROVIDERS) if (re.test(clean)) return name;
  }
  return nameservers.length ? "Another provider" : null;
}

function mask(value) {
  if (value.startsWith("-----BEGIN")) return "-----BEGIN … PRIVATE KEY-----";
  return `${value.slice(0, 7)}… (${value.length} characters)`;
}

function decodeJwtPayload(token) {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = part + "=".repeat((4 - (part.length % 4)) % 4);
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

function scanSecrets(sources) {
  const found = [];
  const seen = new Set();
  for (const { text, where } of sources) {
    for (const p of SECRET_PATTERNS) {
      for (const m of text.matchAll(p.re)) {
        const key = `${p.id}:${m[0]}`;
        if (seen.has(key)) continue;
        seen.add(key);
        found.push({ kind: p.id, label: p.label, severity: p.severity, sample: mask(m[0]), where, fix: p.fix });
      }
    }
    for (const m of text.matchAll(JWT_RE)) {
      const payload = decodeJwtPayload(m[0]);
      if (!payload || typeof payload !== "object") continue;
      const role = payload.role;
      const isSupabase = payload.iss === "supabase" || /supabase/i.test(String(payload.iss || "")) || payload.ref;
      if (!isSupabase && !role) continue;
      const key = `jwt:${m[0]}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (role === "service_role") {
        found.push({
          kind: "supabase-service-role", label: "A Supabase service key (full database access)", severity: "critical", sample: mask(m[0]), where,
          fix: "This key skips every data rule. Rotate it in Supabase now and use it only in server code.",
        });
      } else if (role === "anon" && isSupabase) {
        found.push({
          kind: "supabase-anon", label: "A public Supabase key", severity: "info", sample: mask(m[0]), where,
          fix: "This key is meant to be public, but then your data is only as safe as your row-level security rules. Make sure every table has them switched on.",
        });
      }
    }
  }
  return found;
}

export async function runScan(input) {
  const target = normalizeUrl(input);
  const checkedAt = new Date().toISOString();
  const findings = [];
  const add = (f) => findings.push(f);

  let page;
  try {
    page = await fetchText(target.toString(), MAX_HTML_BYTES);
  } catch (error) {
    add({ area: "Reachability", severity: "critical", title: "We couldn't reach this app", detail: `The request failed (${error?.name === "AbortError" ? "it took longer than 10 seconds" : "no response"}).`, fix: "Check the address. If it's right, the app may be down, which is exactly what happens when nobody is looking after the hosting." });
    return { url: target.toString(), finalUrl: null, status: null, checkedAt, reachable: false, findings, platform: null, domain: null, scriptsScanned: 0, bytesScanned: 0 };
  }

  const { res, text: html } = page;
  const finalUrl = new URL(res.url || target.toString());
  const host = finalUrl.hostname.toLowerCase();
  const https = finalUrl.protocol === "https:";

  if (!res.ok) {
    add({ area: "Reachability", severity: "warning", title: `The app answered with an error (${res.status})`, detail: "The address works, but the page didn't load normally.", fix: "Open the app yourself. If it's broken, someone with hosting access needs to look at it." });
  } else {
    add({ area: "Reachability", severity: "good", title: "The app is online", detail: `It answered in under 10 seconds with status ${res.status}.` });
  }

  if (https) {
    add({ area: "Security", severity: "good", title: "Traffic is encrypted (HTTPS)", detail: "People's data travels to the app privately." });
  } else {
    add({ area: "Security", severity: "critical", title: "The app doesn't use HTTPS", detail: "Anything people type, including passwords, travels in the clear.", fix: "Turn on HTTPS in the hosting settings. Most hosts do it for free." });
  }

  // Hosting and address
  const platform = detectPlatform(host, res.headers, html);
  if (platform?.ownsAddress) {
    add({
      area: "Hosting", severity: "warning", title: `The web address belongs to ${platform.name}`,
      detail: `${host} is ${platform.name}'s address, not yours. If the account that owns this app is closed or stops paying, the link stops working and you can't take it with you.`,
      fix: "Connect a domain the community owns, so you can change hosts later without losing your link.",
    });
  } else if (platform) {
    add({
      area: "Hosting", severity: "info", title: `Looks like it runs on ${platform.name}`,
      detail: `The address is your own, but the app itself lives in a ${platform.name} account. Whoever controls that account controls the app.`,
      fix: `Make sure two community stewards can sign in to the ${platform.name} account, not just the builder.`,
    });
  } else {
    add({ area: "Hosting", severity: "info", title: "We couldn't tell where the app is hosted", detail: "That's fine, but someone in the community should know, and be able to sign in there." });
  }

  // Domain records
  const domain = platform?.ownsAddress ? null : registrableDomain(host);
  let domainInfo = null;
  if (domain) {
    const [rdap, dns] = await Promise.all([
      fetchJson(`https://rdap.org/domain/${encodeURIComponent(domain)}`),
      fetchJson(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=NS`),
    ]);
    const events = rdap?.events || [];
    const registeredOn = events.find((e) => e.eventAction === "registration")?.eventDate || null;
    const expiresOn = events.find((e) => e.eventAction === "expiration")?.eventDate || null;
    const registrarEntity = (rdap?.entities || []).find((e) => (e.roles || []).includes("registrar"));
    const registrar = registrarEntity?.vcardArray?.[1]?.find((x) => x[0] === "fn")?.[3] || null;
    const nameservers = (dns?.Answer || []).filter((a) => a.type === 2).map((a) => String(a.data).replace(/\.$/, ""));
    const dnsProvider = dnsProviderFor(nameservers);
    domainInfo = { domain, registrar, registeredOn, expiresOn, nameservers, dnsProvider };

    if (expiresOn) {
      const days = Math.round((new Date(expiresOn).getTime() - Date.now()) / 86400000);
      if (days < 0) {
        add({ area: "Domain", severity: "critical", title: "The domain has expired", detail: `${domain} expired ${Math.abs(days)} days ago.`, fix: "Renew it now from the registrar account, before someone else buys it." });
      } else if (days <= 60) {
        add({ area: "Domain", severity: "warning", title: `The domain expires in ${days} days`, detail: `${domain} is registered${registrar ? ` with ${registrar}` : ""} until ${expiresOn.slice(0, 10)}.`, fix: "Renew it and switch on auto-renew, paid from an account the community controls." });
      } else {
        add({ area: "Domain", severity: "good", title: `The domain is paid up for ${days} days`, detail: `${domain} is registered${registrar ? ` with ${registrar}` : ""} until ${expiresOn.slice(0, 10)}.` });
      }
    } else {
      add({ area: "Domain", severity: "info", title: "We couldn't read the domain's renewal date", detail: `Some countries' registries don't publish it. Check ${domain} in the registrar account.`, fix: "Make sure the community knows when the domain renews and who pays for it." });
    }
    if (dnsProvider) {
      add({ area: "Domain", severity: "info", title: `DNS is run by ${dnsProvider}`, detail: `Whoever can sign in there can point ${domain} anywhere, or switch it off.`, fix: `Make sure two community stewards can sign in to ${dnsProvider}.` });
    }
  }

  // Secrets in the page and its scripts
  const sources = [{ text: html, where: "the page" }];
  const scriptUrls = new Set();
  for (const m of html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)) scriptUrls.add(m[1]);
  for (const m of html.matchAll(/<link[^>]+rel=["'](?:modulepreload|preload)["'][^>]+href=["']([^"']+\.m?js[^"']*)["']/gi)) scriptUrls.add(m[1]);
  const siteDomain = registrableDomain(host);
  const sameSite = [];
  for (const src of scriptUrls) {
    try {
      const u = new URL(src, finalUrl);
      if (u.protocol !== "https:" && u.protocol !== "http:") continue;
      if (u.hostname === host || registrableDomain(u.hostname) === siteDomain) sameSite.push(u.toString());
    } catch {
      // skip unparseable script addresses
    }
  }
  let bytesScanned = page.bytes;
  const toScan = sameSite.slice(0, MAX_SCRIPTS);
  const scripts = await Promise.all(toScan.map((u) => fetchText(u, MAX_SCRIPT_BYTES).catch(() => null)));
  scripts.forEach((s, i) => {
    if (s?.res?.ok) {
      bytesScanned += s.bytes;
      sources.push({ text: s.text, where: new URL(toScan[i]).pathname.split("/").pop() || "a script" });
    }
  });

  const secrets = scanSecrets(sources);
  const supabaseUrls = new Set();
  for (const s of sources) for (const m of s.text.matchAll(SUPABASE_URL_RE)) supabaseUrls.add(m[1]);

  const serious = secrets.filter((s) => s.severity !== "info");
  if (serious.length === 0) {
    add({ area: "Secrets", severity: "good", title: "No private keys found in the code people download", detail: `We read the page and ${scripts.filter((s) => s?.res?.ok).length} of its script files (${Math.round(bytesScanned / 1024)} KB).` });
  }
  for (const s of secrets) {
    const title = s.severity === "info" ? `${s.label} is in the page (this kind is meant to be public)` : `${s.label} is visible to anyone`;
    add({ area: "Secrets", severity: s.severity, title, detail: `Found in ${s.where}: ${s.sample}.`, fix: s.fix });
  }
  if (supabaseUrls.size && !secrets.some((s) => s.kind === "supabase-anon")) {
    add({ area: "Secrets", severity: "info", title: "The app talks to a Supabase database", detail: "That's normal. Your data is only safe if every table has row-level security switched on.", fix: "Ask whoever has the Supabase account to confirm row-level security is on for every table." });
  }

  // Security headers (minor)
  const hsts = res.headers.get("strict-transport-security");
  const csp = res.headers.get("content-security-policy");
  if (https && !hsts) {
    add({ area: "Security", severity: "info", title: "The browser isn't told to always use HTTPS", detail: "A small hardening step is missing (the HSTS header).", fix: "If your host lets you, switch on HSTS." });
  }
  if (!csp) {
    add({ area: "Security", severity: "info", title: "No content security policy", detail: "A content security policy limits what scripts can run on the page. Many small apps don't have one.", fix: "Optional for now. Worth adding once the app holds sensitive data." });
  }

  return {
    url: target.toString(),
    finalUrl: finalUrl.toString(),
    status: res.status,
    reachable: true,
    https,
    platform,
    domain: domainInfo,
    scriptsScanned: scripts.filter((s) => s?.res?.ok).length,
    bytesScanned,
    findings,
    checkedAt,
  };
}
