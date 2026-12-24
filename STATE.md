# STATE — portfolio reference for agents

Last updated: 2026-12-24 (Cairo). Keep this file short and true. Update the date when you change a fact.

## How to work on these sites (rules that cost us time when broken)

1. Never say a change is live before you have seen it on the live URL. GitHub Pages takes 30-90 s; jobs pages need ~10 s more for the data table.
2. Any JS or CSS change needs a `?v=` bump in every HTML that loads it. If a data file changes, bump the `?v` of the scripts that read it.
3. Verify with a screenshot from the live page, not from the repo.
4. Public pages never tie a site to Egypt, never carry the owner's name/email/phone, and never invent data.
5. Arabic and English are both required. See the translation map below before adding text.

## English translation map (measured 2026-12-24)

| Site | How English works | Risk |
|---|---|---|
| clinic-directory-world | `en/app.js` was a full copy of `app.js`; now both read shared `strings.js` (commit 73b51427). Facility-page keys live only in `strings.js`. | fixed, was highest |
| masar | `DICT` in `app.js`: 79 keys, each `{en, ar}`. Zero missing. | low |
| jobs-site | dictionary in `app.js`: 192 ar / 210 en, 2 keys missing in en (`less_text`, `more_text`). | low |
| capontra-site | `i18n.js`, keys are the Arabic UI strings, missing key falls back to Arabic. Coverage went 53% -> 92% on 2026-12-24 (commit d8927b9, 46 strings added). 9 remaining are dynamic fragments, not keys. | medium |
| hisn | `i18n.js` holds an `EN` map over Arabic HTML. | medium, not yet measured |
| channel-frequencies | separate `en.html` (15 KB, 12 links) next to `index.html` (472 KB, 34 links). English is a summary, not parity. | highest content gap |
| rifqa, bot-results, grace-period | single page | low |

Rule that follows from this: a feature added to the Arabic side does not reach English by itself. Add the key in the shared dictionary first, then wire it.

## Sites that are not on Git-connected deploys

`sakina` (sakina-7ur.pages.dev) and `naseej` (naseej.pages.dev) are Cloudflare Pages **Direct Upload** projects. There is no Git connection and we are not adding one (owner's decision: it is a change to a working project).

Official deploy method for both: manual upload with `wrangler pages deploy site/` using the Cloudflare API token from the vault.

Before any upload: commit a snapshot of the **published** files to `sakina-snapshots` (or `_snapshots/YYYY-MM-DD/` inside the site repo) with a commit message giving the date and what changed. Rolling back must be a checkout, never a rewrite.

## Open work (2026-12-24)

1. channel-frequencies: English home page must cover the same sections as the Arabic one. Satellite detail pages in English are deferred by decision.
2. jobs-site: two missing English keys.
3. hisn: English coverage not measured yet.
4. Search Console: 6 sites still unindexed; daily indexing quota resets, retry scheduled 2026-12-25 10:30 Cairo.
