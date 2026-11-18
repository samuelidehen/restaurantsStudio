# Pilot proposal (T016, ADR-009)

- Status: **confirmed by the owner at 🚦 Gate 3 (2026-11-18, ADR-022)**
- Date: 2026-11-18
- Method: 118 Québec standalone restaurants in Montréal (island), Laval or the South Shore with "pizz" in the name or menu categories → fetched politely (236 pages, 4 min) → parsed. 93 have a menu; 25 have none. Ranked by menu size (richest demo), cuisine must come out as `pizza`.

## Proposed 10

| Slug | Name | City | Items | Sections | Online offer | Delivery area | Accepting online orders |
|---|---|---|---|---|---|---|---|
| `ozias-pizza` | Ozias Pizza | Otterburn Park (South Shore) | 170 | 27 | 10% OFF on your online order! | 10 km | yes |
| `mirano-pizza` | Mirano Pizza | Beloeil (South Shore) | 183 | 27 | 10% OFF on your online order | polygon | yes |
| `centre-pizza` | Centre Pizza | Châteauguay (South Shore) | 181 | 28 | — | polygon | yes |
| `ibo-pizza` | Ibo Pizza | Saint-Bruno-de-Montarville (South Shore) | 179 | 17 | — | polygon | yes |
| `dominic-sous-marins` | Dominic Sous-marins | Montréal (Montréal) | 178 | 17 | — | 4 km | yes |
| `casa-la-pizza` | Casa La Pizza Beloeil | Beloeil (South Shore) | 173 | 22 | — | 10 km | **no** |
| `restaurant-le-surfin` | Restaurant Le Surfin | Montréal (Montréal) | 172 | 20 | — | polygon | yes |
| `vincent-sous-marins-pat` | Vincent Sous-Marins - PAT | Montréal (Montréal) | 172 | 25 | — | polygon | yes |
| `champlain-pizza` | Champlain Pizza | Saint-Jean-sur-Richelieu (South Shore) | 169 | 23 | — | 12 km | **no** |
| `restaurant-paragon-saint-leonard` | Restaurant Paragon | Montréal (Montréal) | 169 | 20 | — | - | **no** |

Mix: 4 Montréal · 0 Laval · 6 South Shore. 3 of them currently show "not accepting online orders" on the marketplace.

## Alternates (next by menu size)

| Slug | Name | City | Items | Sections | Online offer | Delivery area | Accepting online orders |
|---|---|---|---|---|---|---|---|
| `gerry-s-delicatessen` | Gerry's Delicatessen | Montréal (Montréal) | 165 | 20 | — | polygon | yes |
| `le-palais-longueuil` | Le Palais | Longueuil (South Shore) | 160 | 22 | — | - | **no** |
| `elite-pizza` | Elite Pizza | Montréal (Montréal) | 159 | 23 | — | - | yes |
| `vincent-ristorante-pasteria` | Vincent Ristorante & Pasteria | Montréal (Montréal) | 157 | 25 | — | polygon | yes |
| `napierville-pizza` | Napierville Pizza | Napierville (South Shore) | 156 | 27 | — | polygon | yes |
| `st-francois-pizza` | St-François Pizza | Laval (Laval) | 155 | 27 | — | polygon | yes |

Best Laval options, if you want Laval represented: `st-francois-pizza` (155 items), `theo-pizza` (147 items)

## Listed with no menu at all (25)

These listings show "Currently Unavailable" and no items. A demo can't be built from their page, but they may be the most motivated prospects: they have lost marketplace ordering. A demo would need their menu from another source (the restaurant, a PDF or their own site).

- `pizzeria-jolibourg` Pizzeria Jolibourg, Laval (Laval)
- `snm-pizza` SNM Pizza, Dollard-des-Ormeaux (Montréal)
- `west-island-pizza` West Island Pizza, Dollard-des-Ormeaux (Montréal)
- `resto-pizza-jack` Resto Pizza Jack, Montreal (Montréal)
- `a-and-n-pizza-roxboro` A & N Pizza - Roxboro, Montréal (Montréal)
- `mama-zazia-pizza` Mama Zazia Pizza, Montréal (Montréal)
- `notre-dame-pizzeria` Notre Dame Pizzeria, Montréal (Montréal)
- `pizza-expresso` Pizza Expresso, Montréal (Montréal)
- `pizza-provost-lachine` Pizza Provost - Lachine, Montréal (Montréal)
- `pizza-sport` Pizza Sport, Montréal (Montréal)
- `pizzeria-marios` Pizzeria Marios, Montréal (Montréal)
- `pizzeria-muro` Pizzeria Muro, Montréal (Montréal)
- `promo-pizza` Promo Pizza, Montréal (Montréal)
- `triple-pizza-verdun` Triple Pizza - Verdun, Montréal (Montréal)
- `arena-pizzeria-ile-de-ouest` Arena Pizzeria Ile de l'Ouest, Pointe-Claire (Montréal)
- `tornade-pizza` Tornade Pizza, Beloeil (South Shore)
- `chambly-pizzeria` Chambly Pizzeria, Chambly (South Shore)
- `fiori-pizza` Fiori Pizza, Longueuil (South Shore)
- `pizza-favoris` Pizza Favoris, Longueuil (South Shore)
- `pizza-metro-longueuil` Pizza Metro - Longueuil, Longueuil (South Shore)
- `belmont-pizza` Belmont Pizza, Mont-Saint-Hilaire (South Shore)
- `pizza-jardin-du-paradis` Pizza Jardin Du Paradis, Mont-Saint-Hilaire (South Shore)
- `pizza-450` Pizza 450, Saint-Jean-sur-Richelieu (South Shore)
- `pizzarif` Pizzarif, Saint-Jean-sur-Richelieu (South Shore)
- `varennes-pizzeria` Varennes Pizzeria, Varennes (South Shore)
