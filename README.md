<h1 align="center">River Room</h1>

<p align="center">
  A log of my low-stakes poker tournaments, played for fun.<br>
  <a href="https://mcui-games.github.io/poker-tracker/"><b>Open the site →</b></a>
</p>

- **Table**: the bankroll in chips, how it got there, and every tournament dealt out as a card (face up means it paid)
- **Log**: every tournament with notes. Add, edit or delete on the site, then export
- **Lobby**: type in the guarantee, entries and buy-in to see if a tournament is worth it at the current bankroll
- **Stats**: results by buy-in, by month and by type, plus the biggest cashes

Amounts are in **rivs**, a made-up currency.

## Updating

Everything lives in `public/data/tracker.json`, one tournament per line. Changes made on the site stay in that browser until they're published: **Log → Export tracker.json**, then replace the file here. Once it's live, the site clears the pending changes by itself.

The bankroll is one running total of every tournament since the first, in March 2025.

## Developing

`npm ci`, then `npm run dev`. `npm test` checks the math and the data file. Pushing to `main` deploys to GitHub Pages.

The built site loads nothing from anyone else: fonts are bundled and a Content Security Policy blocks outside requests.
