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

The official lockup is in the header and hero (`index.html`, and the header on `404.html`):

- Still orange koi mark: `logo/koi-fish-orange.png`
- “Koi” in self-hosted Tangerine Bold, ivory (`#F4EBDD`), never on fire
- “Flame” in Cormorant Garamond italic 600, burned live by the same WebGL fire as the viewport border (`flame.js`). The fish stays still.

If WebGL is missing, a still PNG of the official wordmark (`logo/wordmark-still.png`) is shown instead. `prefers-reduced-motion: reduce` draws one still fire frame. Favicons and the apple-touch icon use the official orange koi tile; `og-image.jpg` is a still of the lockup.

### Why a koi?

A short “Why a koi?” section sits directly under the hero (before About). It tells the Dragon Gate legend next to the official orange koi. The copy is applied by `sitepages.py`.

### About

The About section on the home page uses Michael’s studio copy (games and apps, web/social help for creators, and a contact line). There is no section heading for now — the “About” eyebrow stays, then the three paragraphs. “websites and social media” links to `web-design.html`; “our inbox” is a mailto to hello@koiflame.com. That body is applied by `sitepages.py` when you regenerate.

### Coming soon trailers (Azhurel and Apron Pocket)

A “Coming soon” section sits on the home page directly after “Why a koi?” (before About), and as the first content row on `games.html`. The two titles are Azhurel and Apron Pocket. Each card has a small “Games & Apps” tag (no platform listed yet), a short “Coming soon.” line, a Notify me button, and a media slot ready for a trailer.

To add a trailer later, put a poster image and an MP4 in a folder under `games/`, then add a `<video>` inside that card’s `.soon-media` in `sitepages.py` (`soon_card()`), for example:

```html
<video class="soon-video" muted loop playsinline preload="metadata" poster="games/azhurel/poster.jpg">
  <source src="games/azhurel/trailer.mp4" type="video/mp4">
</video>
```

Keep the existing `.soon-poster` fallback underneath the video. After editing the card markup, re-run `/workspace/koiflame-legal-build/build_all.sh` (or `sitepages.py`). `script.js` will autoplay the muted loop only when Easy read is off and the visitor has not requested reduced motion; otherwise the poster (or the placeholder art) is shown. Do not invent a genre, platform, or description until those are ready.

When a title has its own page, see `games/README.md`.

### “Notify me” signups (MailerLite)

Each Coming soon card’s **Notify me** button is a link to that game’s hosted MailerLite share page (opens in a new tab). That link is the fallback when JavaScript is off or the embedded form fails.

With JavaScript, clicking **Notify me** expands an inline panel under the card (`aria-expanded` / `aria-controls`) that holds that game’s MailerLite embedded form (`<div class="ml-embedded" data-form="…">`). The MailerLite universal script (account `2845921`) is loaded only on the first click, and only on pages that have these buttons (`index.html`, `games.html`). If the script or form does not appear within about 12 seconds, the panel shows the share-page link prominently. Close with the panel’s Close button, Escape, or a second click on Notify me.

| Game | Embedded form (`data-form`) | Share page (fallback) |
| --- | --- | --- |
| Azhurel | `1lBGiS` | https://preview.mailerlite.io/forms/2845921/206506582257698179/share |
| Apron Pocket | `ufUw3J` | https://preview.mailerlite.io/forms/2845921/206506662919407230/share |

The card markup lives in `soon_card()` / `NOTIFY_FORMS` in `/workspace/koiflame-legal-build/sitepages.py`; the behavior is the “Notify me” block at the end of `script.js`; styles are the “inline Notify me signup panel” block in `styles.css`. MailerLite loads from `assets.mailerlite.com`, `assets.mlcdn.com`, and `groot.mailerlite.com`, and the forms include Google reCAPTCHA (`www.google.com/recaptcha`). The site sets no Content-Security-Policy. As of Dec 2026 the MailerLite forms are saved but not enabled until the koiflame.com sender domain is authenticated in MailerLite.

### Contact form (`NOTE_FORM_ACTION`)

The Contact section has a “Leave us a note” form (optional name, email for replies, and a message) that posts to [FormSubmit](https://formsubmit.co) at `hello@koiflame.com`. No FormSubmit account is required. Config is at the top of `script.js`:

```js
const NOTE_FORM_ACTION = "https://formsubmit.co/ajax/hello@koiflame.com";
const NOTE_FORM_FALLBACK = "https://formsubmit.co/hello@koiflame.com";
```

JavaScript sends the note with `fetch` and shows a success or error message on the page. If JS fails, the form still POSTs to FormSubmit. There is also an “Or email hello@koiflame.com” link.

**First submission:** FormSubmit will send a one-time activation email to `hello@koiflame.com`. Click that link (it forwards to Yahoo) or notes will not arrive. To use Formspree later, change both constants to the Formspree endpoint.

### “Get updates” signup (MailerLite)

The home page Updates section (“Be the first to hear when there’s news.”) uses the MailerLite embedded form “KoiFlame – Get updates” (account `2845921`, `data-form="aGXyno"`, group “KoiFlame updates”, double opt-in, email only).

Until the embedded form is ready, the slot shows a tidy placeholder: a **Get updates** button that links to the hosted share page, https://preview.mailerlite.io/forms/2845921/206508092256421645/share (opens in a new tab). That link is also the no-JS fallback. With JavaScript, `script.js` loads the shared MailerLite loader when the section comes within about 600px of the viewport, or immediately if the placeholder button is clicked, so there are no MailerLite requests on page load while the section is far down the page. If the form fails to load, the button goes back to being the share-page link and a note says the form didn’t load here.

The markup is `UPDATES_ML_SLOT` / `patch_updates_signup()` in `/workspace/koiflame-legal-build/sitepages.py`. All three MailerLite embeds share the `.kf-ml` styling in `styles.css`.

### Flame border

The fire around the edge of the page is `flame.js`: one transparent WebGL canvas (`#flame-gl`) that draws scrolling noise fire rising inward from all four edges, with a few tiny embers. It is decorative (`aria-hidden`, `pointer-events: none`), caps the pixel ratio, runs at about 30 fps, and pauses when the tab is hidden. With `prefers-reduced-motion` it draws one still frame (soft glow). If WebGL is unavailable, the inline SVG flame in the page is used instead.

Tweak the look in `flame.js`: `uReach` (flame height, set in `resize()`), and the `heat` line in the shader. `?flame-t=3.0` on the URL freezes the fire at that moment (handy for screenshots).

### Visitor counter (GoatCounter)

A private, privacy-friendly visitor count is ready to hook up, but it is off until you add a site code. Nothing appears on the page itself — only you see the numbers, on GoatCounter’s dashboard.

1. Create a free account at [goatcounter.com](https://www.goatcounter.com).
2. Add a site and choose a code (for example `koiflame`). Your private stats will live at `https://koiflame.goatcounter.com`.
3. In `script.js`, at the top, set:

   ```js
   const GOATCOUNTER_CODE = "koiflame";
   ```

   Use your own code in place of `koiflame`. Until that string is set, the analytics script does not load and no data is sent. The site works the same either way.

`index.html` and `404.html` both load `script.js`, so both pages are counted once the code is set.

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

- Footer credit is `© 2026 KoiFlame Studios LLC`. The company is an Oregon limited liability company, formed November 30, 2026. See `LEGAL-TODO.md`.
- Branding on the logo is **KoiFlame**, not the legal name.
- This is a static site: HTML, CSS, and a little vanilla JavaScript. Fonts are self-hosted in `fonts/` (Tangerine Bold, Cormorant Garamond, and Outfit). Tangerine is SIL OFL 1.1; see `fonts/OFL-Tangerine.txt`.


## Legal pages

`privacy.html`, `terms.html`, `eula.html`, and `delete-account.html` are plain static pages that share the site header and border. They are **drafts/templates, not legal advice**, with every unknown marked `[PLACEHOLDER: …]`. Read `LEGAL-TODO.md` before publishing. The footer “Legal” row on every page links to them.

## Pages, menu, and Easy read

- Main menu: **Games & Apps** (`games.html`), **Web Design** (`web-design.html`), **About** and **Contact** (sections on `index.html`). Legal pages live in the footer only. The footer also repeats the main links.
- `games.html` opens with a Coming soon row for Azhurel and Apron Pocket, then a reserved Apps placeholder. Replace the Apps `[PLACEHOLDER: …]` card when an app is announced.
- `web-design.html` is the Web Design by KoiFlame page. Pricing is on the page: website $350 one-time (up to 5 pages), Care plan $60/month, social media $100 or $150/month, 25% off when social is bundled with a web package, and add-ons from $50–$100. The portfolio is still a placeholder. The quote button is `mailto:hello@koiflame.com?subject=Web%20design%20quote`.
- **Easy read** is a small switch in the header (and inside the phone menu). It sets `data-easy="1"` on `<html>` and saves `kf-easy-read` in `localStorage`. A tiny inline script in each page’s `<head>` applies it before first paint. When on: no WebGL at all (`flame.js` exits before creating a context), no border/atmosphere/motifs/glows/animation, a light high-contrast theme, bigger text, and a plain dark “KoiFlame” text lockup next to the still koi. Turning it off reloads the page so the fire restarts. All CSS lives in the “EASY READ MODE” block at the end of `styles.css`.
- `games.html`, `web-design.html`, the legal pages, and the shared header/footer are generated by `/workspace/koiflame-legal-build/build_all.sh` (runs `sitepages.py` then `gen.py`). `index.html` and `404.html` are patched in place by `sitepages.py` (header, footer links, head script). To change the menu or footer everywhere, edit `sitepages.py` and re-run it.
