# Deploying the demos (T061)

Demos live at `https://haven-demos.pages.dev/<slug>-<token>/` (ADR-026) on the Cloudflare Pages
project `haven-demos`, uploaded directly from `dist/` (no Git integration on the Cloudflare side).

## Day to day
- **Automatic:** every push to `main` that passes CI runs the `deploy` job, which runs `pnpm demos:deploy`.
- **By hand:** `pnpm demos:deploy` (reads `.env`). `--skip-build` uploads the current `dist/` after the checks.

`demos:deploy` builds every restaurant that has a `deploy.json` (with `DEMO_ORIGIN`, so link
previews work), rebuilds the gallery, then refuses to upload unless:
- `_headers` sets `X-Robots-Tag: noindex, nofollow` on `/*` and `robots.txt` disallows everything;
- every HTML page has the noindex meta and there is no sitemap;
- every `og:image` is on `DEMO_ORIGIN`;
- the gallery exists.

## Secrets
| Name | Where | What |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | `.env`, GitHub secret | Custom token: Account · Cloudflare Pages · Edit; Account · Access: Apps and Policies · Edit |
| `CLOUDFLARE_ACCOUNT_ID` | `.env`, GitHub secret | Dashboard → Workers & Pages → Account ID |
| `ACCESS_EMAILS` | `.env` only | Comma-separated emails allowed into the gallery |

Never print or commit the token. To copy `.env` values into GitHub without echoing them:
`printf %s "$CLOUDFLARE_API_TOKEN" | gh secret set CLOUDFLARE_API_TOKEN`.

## The private gallery (Cloudflare Access, ADR-014)
`pnpm demos:access` creates or updates the Access application **"Haven Studios demo gallery"**:
- Covers `haven-demos.pages.dev/gallery` **and** `*.haven-demos.pages.dev/gallery`. Every deploy also
  gets its own preview address (`<hash>.haven-demos.pages.dev`), which would otherwise bypass the login.
- Policy "Owner only": allow the emails in `ACCESS_EMAILS`. Session: 30 days.
- Run it again after changing `ACCESS_EMAILS`.

One-time setup in the dashboard (the API token is deliberately not allowed to change login methods):
1. Zero Trust → choose a team name → Free plan. (Done 2026-11-19, team `haven-studios`.)
2. Zero Trust → Settings → Authentication → Login methods → **Add new → One-time PIN**, so allowed
   emails get a code by email. Without it, the only option is "Sign in with Cloudflare".

## Checks after a deploy
```
curl -sI https://haven-demos.pages.dev/<slug>-<token>/fr/ | grep -i x-robots-tag   # noindex, nofollow
curl -s https://haven-demos.pages.dev/robots.txt                                  # Disallow: /
curl -s -o /dev/null -w '%{http_code}\n' https://haven-demos.pages.dev/gallery/   # 302 → cloudflareaccess.com
```

## Taking a demo down
Delete its `content/restaurants/<slug>/deploy.json` and push (or redeploy); its folder disappears
from the next upload. Its old URL stops working once that deploy is live.
