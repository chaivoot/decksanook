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

All shop names, players, scores and news are sample data defined in each page.
