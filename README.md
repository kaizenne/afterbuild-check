# Afterbuild Check

**Who holds the keys to your community's app?**

Live prototype: https://afterbuild-check-41468f94.base44.app
Project home and ownership standard: https://github.com/kaizenne/afterbuild

AI lets anyone build a tool for their community in a weekend. Then the builder moves on, and nobody can fix it, pay for it or even sign in. Afterbuild Check shows whether a community could keep its tool running without the person who built it.

## What it does

1. **Scans the app's public face.** It reads only what any visitor's browser downloads, plus public domain records (RDAP) and public DNS:
   - Is the app online and encrypted (HTTPS)?
   - Which platform hosts it, and does the platform own the web address?
   - Who registered the domain, when it expires, and who runs its DNS.
   - Are private keys exposed in the page or its scripts (OpenAI, Anthropic, Stripe, AWS, GitHub, Supabase service keys, private keys)? Matches are masked and never stored.
2. **Asks nine ownership questions** only the community can answer: who holds the domain, hosting, billing and admin access; whether the builder still has access; whether keys were rotated; whether a backup was ever restored; where the code lives; whether there is a written agreement.
3. **Gives one verdict**: Lockout-ready, Partly in your hands, or Builder-dependent, with a "Fix first" list.
4. **Walks the community through the Lockout Test**: can two stewards lock the builder out and keep the app running for its users?

It never signs in, never sends data to the app, never touches the app's database, and stores nothing.

## Documents

- [The Afterbuild ownership standard, draft v0.1](docs/STANDARD.md)
- [Baseline audit of six live apps, December 2026](docs/BASELINE-AUDIT.md)

## Where the logic lives

- `src/lib/scan.server.js`: the passive scan (platform, domain, DNS, exposed keys, headers).
- `src/lib/ownership.js`: the nine questions, scoring, verdict and Lockout Test steps.
- `src/routes/index.jsx` and `src/components/afterbuild/`: the page.

Built with TanStack Start on Base44, by Lola Adey for VibeCode Africa. Licensed under the Mozilla Public License 2.0 (see the project repository).

## Status

Prototype v0.1, December 2026. Planned next: account-level checks for one AI builder (who are the admins, when were keys last rotated), a drift check that runs weekly, and a guided handover flow for community stewards.
