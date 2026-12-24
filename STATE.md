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
| jobs-site | dictionary in `app.js`: 192 ar / 210 en. The two missing English labels (`more_text`, `less_text`) were added on 2026-12-24 (commit b8511e4). | low |
| capontra-site | `i18n.js`, keys are the Arabic UI strings, missing key falls back to Arabic. Coverage went 53% -> 92% on 2026-12-24 (commit d8927b9, 46 strings added). 9 remaining are dynamic fragments, not keys. | medium |
| hisn | `i18n.js` holds an `EN` map over Arabic HTML; elements carry `data-t` keys. Measured 2026-12-24 on index/system/benchmark/assess: **0% Arabic left** in visible text (only the language-switcher label stays Arabic). | low |
| channel-frequencies | separate `en.html` (15 KB, 12 links) next to `index.html` (472 KB, 34 links). English is a summary, not parity. | highest content gap |
| rifqa, bot-results, grace-period | single page | low |

Rule that follows from this: a feature added to the Arabic side does not reach English by itself. Add the key in the shared dictionary first, then wire it.

## Sites that are not on Git-connected deploys

`sakina` (sakina-7ur.pages.dev) and `naseej` (naseej.pages.dev) are Cloudflare Pages **Direct Upload** projects. There is no Git connection and we are not adding one (owner's decision: it is a change to a working project).

Official deploy method for both: manual upload with `wrangler pages deploy site/` using the Cloudflare API token from the vault.

Where the source lives: **sakina** is the repo `qalabi/sakina` (published files are under `site/`). **naseej has no repo of its own** - its source is in the repo `qalabi/store`, so that is where naseej snapshots and docs go. Looking for a repo called `naseej` wastes time; there is none.

Before any upload: commit a snapshot of the **published** files to `_snapshots/YYYY-MM-DD/` inside the site repo, with a `MANIFEST.txt` giving HTTP status, byte size and a short sha256 per file, and a commit message with the date and what changed. Rolling back must be a checkout, never a rewrite.

Snapshots taken and **rollback-tested**: sakina `d5b012f` (17 files, 17/17 sha256 matched on checkout), naseej `716c211` in `qalabi/store` (5 files).

## Open work (2026-12-24)

1. channel-frequencies: English home page must cover the same sections as the Arabic one. Satellite detail pages in English are deferred by decision.
4. Search Console: 6 sites still unindexed; daily indexing quota resets, retry scheduled 2026-12-25 10:30 Cairo.

## Shared test account (created 2026-12-24)

One test account on the shared Supabase project `looepytttvyowhtenmnp` (used by jobs-site, capontra, hisn, invoice-check):

- Email: `dxm9611+masar-test@gmail.com`
- Password: stored in the Vault as `Wazaef test account (demo)`. Never write it in a file or a commit.
- Created through the jobs-site sign-up form, then signed in on capontra with the same credentials (same project, so one account works on both). Both screenshots: `/downloads/cloud-browser-20261224-111321.png` (jobs) and `/downloads/cloud-browser-20261224-111416.png` (capontra).
- The sign-up form requires a mobile number; this account has a placeholder `0000000000`. Do not use it for anything that would contact a real person.

## Deploying sakina and naseej without a token (2026-12-24)

Cloudflare Pages dashboard upload works from the browser without an API token, but the upload inputs need files that exist on the browser's machine, which ours do not. The working method:

1. Open `dash.cloudflare.com` -> Workers & Pages -> the project -> **Create deployment**.
2. In the page's JS context, fetch the repo tree from the GitHub API, fetch every file from `raw.githubusercontent.com` **with a cache-busting query** (raw caches for a few minutes and will otherwise ship the previous commit), build a store-only ZIP in the page, and assign it to the `.zip` file input through `DataTransfer`.
3. Click **Save and deploy** (environment: Production).

Both sites were deployed this way on 2026-12-24 and verified live.
