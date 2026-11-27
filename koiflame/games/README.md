# Game pages

This folder is ready for a page per game, later.

Suggested pattern, once a title is announced:

```
games/
  the-game-slug/
    index.html   ← same visual language as the homepage
    ...assets
```

Until then, the homepage Games section holds two clearly marked “Coming soon” placeholder cards. Don’t invent names, dates, or lore just to fill them.

To add a third (or fourth) card on the homepage, duplicate one `<article class="game-card">` in `index.html` and leave it as a placeholder until the real title is ready. When a game has its own page, point the card at `games/the-game-slug/`.

All paths should stay relative, so the site still works under a subpath (for example `/Rental-Demos/koiflame/games/the-game-slug/`).
