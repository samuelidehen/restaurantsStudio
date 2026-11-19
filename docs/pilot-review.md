# Pilot review (T070, 2026-11-19)

The 10 pilot demos (ADR-009) were rebuilt and reviewed against their menu data, their `review.md` notes and the pitch-kit audit. This is the state each one is pitched in.

## Fixes made
- **Shouted names.** Several menus are typed in capitals ("SOUS-MARINS", "PIZZA AU POULET"). `data:parse` now writes any all-caps section or item name, or description, in sentence case (`packages/ingest/src/tidy-case.ts`), keeping numbers, sizes and food acronyms (BBQ, BLT, XL). Names that already mix case keep their emphasis ("La Spéciale PARAGON"). It mostly affected Centre Pizza (about 50 names), then Ozias, Le Surfin and Vincent. Every restaurant gets this fix when it is next parsed.
- **Duplicates hidden** with `menu-overrides.json`: Dominic's second "Brochette de filet mignon" (`132179`) and Casa La Pizza's second "Burger au poulet" (`54829`). Both were the same dish at the same price, listed twice in the same section.
- **Typo:** Centre Pizza's "6) Végétrien" sub now reads "6) Végétarien" (override on `90960`).

## Checked and left as they are
- **Items with no price** (13 across 8 pilots: drinks such as "Breuvages (355ml)", plus Paragon's "Pitas individuels"). The source lists them at $0.00 because the price depends on the flavour or size, and those choices aren't in the public page. The demo shows "Prix sur demande" with a call button, which is honest. Inventing prices would not be. Ask for them during the pitch.
- **Assumed pizza sizes** (24–59 items per pilot): S/M/L/XL at +$0/+$3/+$6/+$9 over the listed price, marked as assumed in `review.md`. The real sizes are the first thing to confirm with a restaurant that says yes.
- **Large prices** are real group and party offers: Paragon's "Spéciaux pour groupes" ($85–$210, for 10 people) and Centre Pizza's "4 Pizzas 18"" ($93.99).
- **Pizza names kept in French in English** ("Québécoise", "Hourra Québec", "La Montréalaise") are proper names, not missing translations.
- **Brand:** no pilot needs a `brand.json`. Colours, templates and heroes all come from the defaults the owner approved at Gate 5 (ADR-027) and the photo library (ADR-029).

## Pitch notes per pilot
| Pilot | Items | Current site (mobile Perf) | Online ordering today | Angle |
|---|---:|---|---|---|
| Ozias Pizza, Otterburn Park | 170 | oziaspizza.com (56) | none | Ordering where there is none |
| Mirano Pizza, Beloeil | 183 | miranopizza.ca (50) | third-party | Keep the commission |
| Centre Pizza, Châteauguay | 181 | centrepizza.ca (56) | third-party | Keep the commission; cleaner menu |
| Ibo Pizza, Saint-Bruno | 179 | ibopizza.com (39) | direct | Speed: their site is the slowest |
| Dominic Sous-marins, Montréal | 177 | dominicsousmarins.com (57) | third-party | Keep the commission |
| Casa La Pizza, Beloeil | 172 | none found | — | A first website |
| Restaurant Le Surfin, Montréal | 172 | none found | — | A first website |
| Vincent Sous-Marins (PAT), Montréal | 172 | none found | — | A first website |
| Champlain Pizza, Saint-Jean | 169 | champlainpizza.com (59) | third-party | Keep the commission |
| Restaurant Paragon, Saint-Léonard | 169 | none found | — | A first website; group orders |

The demos score 99–100 on the same Lighthouse test.
- QA after the T070 fixes: 40/40 e2e and 100/100/100/100 on every pilot. Pitch kits regenerated with the studio contact line; no draft watermark.
