# Game pages

This folder is ready for a page per game, later.

Suggested pattern, once a title is announced:

```
games/
  the-game-slug/
    index.html   ← same visual language as the homepage
    ...assets
```

Azhurel and Apron Pocket already appear on Coming soon cards (home page after “Why a koi?”, and at the top of `games.html`). Don’t invent genre, platform, dates, or lore for them. Trailer files live in a slug folder here (Azhurel: `games/azhurel/trailer.mp4`, `poster.jpg`, `trailer-poster.jpg`; `apron-pocket` later); see the site README, “Coming soon trailers,” for the markup to add in `sitepages.py`.

When a game has its own page, point the card at `games/the-game-slug/`.

All paths should stay relative, so the site still works under a subpath (for example `/Rental-Demos/koiflame/games/the-game-slug/`).
