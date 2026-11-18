# Menu fixtures

Public menu pages saved once for parser tests (T011). Never refetch them in tests; the parser must work offline.

| File | Source | Items | Sections | Why |
|---|---|---|---|---|
| `ozias-pizza.{fr,en}.html` | `https://order.restomenu.com/{fr,en}/ozias-pizza/menu` | 170 | 27 | Pilot pizzeria; has a `makesOffer` (10% online) |
| `nouveau-delhi.{fr,en}.html` | `https://order.restomenu.com/{fr,en}/nouveau-delhi/menu` | 124 | 23 | Indian, Montréal; no offer |
| `yama-sushi.{fr,en}.html` | `https://order.restomenu.com/{fr,en}/yama-sushi/menu` | 133 | 15 | Sushi, Boucherville; section names with `•` and `(2 pieces)` |

- Fetched 2026-11-18 ~18:57 UTC, one request at a time, 2 s apart, generic User-Agent. robots.txt allows all paths (`Disallow:` empty).
- Scrubbed with `pnpm fixtures:scrub`: Google API key, Maps session token, CSRF token, analytics ID. `tests/unit/scrub.test.ts` fails if any come back.
- FR and EN pages have the same `data-item` ids (verified for all three).
