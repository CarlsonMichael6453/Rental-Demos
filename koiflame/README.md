# KoiFlame website

A static landing page for KoiFlame, an indie studio making multiplayer mobile games, with Steam on the horizon.

No build step. Open `index.html` over HTTP (GitHub Pages, or any static host). Relative paths only, so the site can live first at:

`https://carlsonmichael6453.github.io/Rental-Demos/koiflame/`

The intended custom domain is **koiflame.com**. **koiflamestudios.com** already redirects there.

There is no `CNAME` file in this folder on purpose. Add one only when this site moves to its own GitHub Pages repository (see Deploy, below).

---

## What to swap

Everything that still needs a real value is marked in the page with a dashed gold outline and a `[PLACEHOLDER: …]` label, or lives in one clearly commented config spot.

### Logo

In `index.html` (header and hero) and `404.html`, look for:

```html
<!-- LOGO: swap for image later -->
```

Replace the text wordmark (`Koi` + italic `Flame`) and/or the small SVG mark with an `<img>` when a final logo exists. Keep the `wordmark` class so spacing still works. The SVG favicon is `favicon.svg`; `apple-touch-icon.png` is the home-screen icon.

### Tagline

The hero uses: **Multiplayer games, forged with heart.**

Two alternates are saved in an HTML comment just above the tagline in `index.html`:

- Mobile multiplayer, with Steam on the horizon.
- An indie studio making multiplayer games — first on mobile, then on Steam.

### About line

The About section has a personal sentence marked:

`[PLACEHOLDER: a short line about who you are, or why you make games]`

Fill it in, then remove the `placeholder` class and `data-placeholder` attribute.

### Games

Two “Coming soon” cards are placeholders with no invented titles. Swap in a name, art, and a short description when a game is ready to show. Duplicate a card for another title, or lift a game into its own page under `games/` (see that folder’s README).

### Email signup (`FORM_ACTION`)

The form UI is live, but there is no backend yet. In `script.js`, at the top:

```js
const FORM_ACTION = "";
```

Set that to a Formspree, Buttondown, or Mailchimp endpoint when you’re ready to collect addresses. Until it is set, submitting shows a friendly **Signups open soon** message and does not send data anywhere.

### Contact email

The page lists `hello@koiflame.com` as a `mailto:` link. **That mailbox has not been set up yet.** When it exists, keep or change the address, and remove the `[PLACEHOLDER: email not set up yet]` note plus the `placeholder` class on the link.

### Social links

Steam, Discord, X, TikTok, YouTube, and Instagram all live in one list at the bottom of `index.html`, marked:

```html
<!-- SOCIAL LINKS: replace each href="#" when the account is ready,
     then remove the data-placeholder attribute on that link. -->
```

Until a link is filled in, the icon stays `#`, shows a “Coming soon” tooltip, and does not navigate.

### Open Graph image

`og-image.jpg` is 1200×630. The `og:image` and Twitter image tags use a relative path so they resolve on whatever host serves the page. Once koiflame.com is live, you can optionally change those tags to absolute URLs (`https://koiflame.com/og-image.jpg`) if a particular crawler needs them.

---

## Deploy

### While the site lives under Rental-Demos

Publish the contents of this folder to:

`https://github.com/CarlsonMichael6453/Rental-Demos` → `/koiflame/`

GitHub Pages will serve it at:

`https://carlsonmichael6453.github.io/Rental-Demos/koiflame/`

Do **not** add a `CNAME` file while it shares that repository.

### When it moves to its own repo (koiflame.com)

1. Create a dedicated repository and enable GitHub Pages from the `main` branch (or `/docs`), with this folder’s files at the repo root.
2. Add a `CNAME` file at the root containing a single line:

   ```
   koiflame.com
   ```

3. At Porkbun, point **koiflame.com** at GitHub Pages with these A records:

   - `185.199.108.153`
   - `185.199.109.153`
   - `185.199.110.153`
   - `185.199.111.153`

   And, if you use the `www` host, a CNAME of `www` → `carlsonmichael6453.github.io`.

   (GitHub also supports an AAAA set for IPv6; their current docs list those if you want them too.)

4. In the repository Settings → Pages, set the custom domain to `koiflame.com` and wait for HTTPS to finish provisioning.

**koiflamestudios.com** can keep its 301 redirect to koiflame.com.

---

## Notes

- Footer credit is `© 2026 KoiFlame Studios`. Don’t add “LLC” until the Oregon entity is actually formed.
- Branding on the logo is **KoiFlame**, not the legal name.
- This is a static site: HTML, CSS, and a little vanilla JavaScript. Fonts are self-hosted in `fonts/` (Cormorant Garamond + Outfit).
