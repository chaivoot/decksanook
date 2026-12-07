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
| `/` | Home: shop search with suggestions, events, weekly ranking, news |
| `/gyms`, `/gyms/:id` | Shop list and shop page |
| `/event`, `/event/:id` | Events list; event page with registration, pairings and standings |
| `/match/:id` | A player's match: report the result, confirm it, or flag it for staff |
| `/rankings` | A shop's ranking by week, month or all time (rankings are per shop only) |
| `/profile`, `/players/:id` | Player profile, badges and history |
| `/decks/:id`, `/decks/new` | A deck and the deck editor |
| `/news/:id` | News article |
| `/login` | Sign in or register |
| `/admin` | Back office (shops, events, news, ownership requests) |
| `/admin/events/:id` | Staff control room for running an event |
| `/admin/setup` | One-time database setup |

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

## Back office

The site has a small API (`api/index.ts`, one Vercel function) backed by Neon Postgres and Vercel Blob.
Without it the public pages still work from the bundled `src/data/shops.json`.

Environment variables (set in Vercel → Project → Settings → Environment Variables):

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon pooled connection string |
| `AUTH_SECRET` | Random string, 16+ characters, signs login cookies |
| `SETUP_TOKEN` | 12+ characters, required once on `/admin/setup` |
| `BLOB_READ_WRITE_TOKEN` | Added automatically when a Vercel Blob store is connected |

First run: deploy, open `/admin/setup`, enter the setup token and the first admin account.
This creates the tables and imports the bundled shops (existing rows are never overwritten).

- `/admin` – admins manage every shop, events, news and ownership requests; shop owners manage only their approved shops and events.
- `/login` – sign in or register. Owners request access from a shop page; an admin approves it.

Local development needs a Postgres database:

```bash
DATABASE_URL=postgres://... AUTH_SECRET=... SETUP_TOKEN=... npm run dev:api
```

```bash
npm run dev
```

## Tournaments

Players register on an event page. Shop staff start the event from `/admin/events/:id`, which closes
registration and creates Swiss pairings (`api/_lib/swiss.ts`). The winner reports the result, the
opponent confirms or disputes it, and staff can set any result directly. Once every table of a round
is confirmed, staff pair the next round or finish the event.

Ranking points come only from confirmed matches: win 2, draw 1, plus 3 for each event attended.

## Following and decks

Players can follow each other and keep decks on their profile. A deck is public, private, or
"by request": a follower asks to see it and the owner approves or rejects each request from their
profile. The card list is only sent to viewers who are allowed to read it (`api/_lib/social.ts`).

New tables are created automatically the first time a newer version needs them, so `/admin/setup`
only has to be run once.
