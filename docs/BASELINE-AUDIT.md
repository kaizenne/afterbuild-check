# Baseline audit, December 16, 2026

We ran Afterbuild Check v0.1 on six live apps built or run by Lola Adey and VibeCode Africa.

| App | Runs on | Who owns the web address | Private keys in the downloaded code |
| --- | --- | --- | --- |
| The Crossing | Base44 | Base44 (platform address) | None found |
| SEEN Hub | Base44 | Own domain, registered with GoDaddy | None found |
| PIPA | Lovable | Lovable (platform address) | None found; a public Supabase key, which is expected |
| VibeCode Africa website | Lovable | Own domain, GoDaddy registrar, Cloudflare DNS | None found; a public Supabase key, which is expected |
| Use, Train, Earn with AI page | Base44 | Own domain, registered with GoDaddy | None found |
| AI Stories with Lola store | Base44 | Own domain, registered with GoDaddy | None found |

## What it shows

- **No private keys were exposed** in any of the six. The page and up to eight script files were read for each.
- **Two of six live on a platform's address.** If the account behind them closed, the link would go with it, and the community couldn't move it.
- **All six depend on platform accounts held by one person or one small team.** The scan can't see this; the ownership questions do. This is the gap Afterbuild is built to close.

Ownership answers for VibeCode Africa's community builds: the domains, hosting accounts and admin access are all held by VibeCode Africa's technical team. Each tool has survived only as long as its builders kept working on it.
