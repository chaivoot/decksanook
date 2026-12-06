# DeckSanook

MVP front end for DeckSanook: find card shops (gyms), join events, report match results and follow weekly rankings. Thai-language UI, dark "Night Table" theme.

## Run

```bash
npm install
npm run dev
```

`npm run build` type-checks and builds to `dist/`.

## Screens

| Route | Screen |
| --- | --- |
| `/` | Home |
| `/gyms` | Gym search |
| `/gyms/:gymId` | Gym page |
| `/event` | Live event |
| `/event/report` | Report a result (winner submits) |
| `/event/confirm` | Confirm a result (opponent's view) |
| `/rankings` | Rankings |
| `/profile` | Player profile |
| `/shop` | Shop dashboard (desktop) |

## Structure

- `src/styles/tokens.css`: colour, type and layout tokens
- `src/styles/base.css`: shared classes (cards, lists, tags, buttons, bottom nav)
- `src/components/`: shared components (`Icon`, `Avatar`, `GameTag`, `RankRow`, `BottomNav`, ...)
- `src/pages/`: one component and stylesheet per screen

## Shop data

`src/data/shops.json` holds real trading-card-game shops in Thailand, compiled in December 2026 from each publisher's official lists:

- Pokémon TCG Thailand shop map and official event search (asia.pokemon-card.com/th)
- Wizards of the Coast store locator (Magic)
- Thai Vanguard registered-shop list (thaivanguard.net, dated March 2025)
- Bandai official store lists for One Piece and Union Arena (2023 to mid-2024)

A shop is included only if an official list from 2024 or later names it. Only fields a source states are stored; `verified` is the year of the latest listing. Shops the Pokémon site marks as terminated are left out. Board-game shops stay only when there is clear evidence of organised card play: they host official in-store events, appear on two or more games' lists, or name card games in the shop name. Digimon and current Yu-Gi-Oh! lists were not available online, so those games are under-represented.

Events, players, rankings and news are still sample data defined in each page, and the shop names inside them are fictional.
