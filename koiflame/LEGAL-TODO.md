# Legal TODO (Michael)

The legal pages are **drafts/templates, not legal advice**. They were written in plain English to cover the website now and the games later. **Have an Oregon business/privacy attorney review them before you publish or submit any app to a store.** Nothing has been published.

Pages: `privacy.html`, `terms.html`, `eula.html`, and `delete-account.html`. Every remaining unknown is shown on the page in a dashed gold `[PLACEHOLDER: …]` box. Search the files for `[PLACEHOLDER` to find them all. Each page also starts with a visible "Draft for review" box and an HTML comment saying it's a template.

When ready to publish: fill the remaining placeholders, delete the "Draft for review" `<aside class="legal-draft">` from each page, and set the effective dates.

## Filled in

- **Legal entity.** KoiFlame Studios LLC is an Oregon limited liability company, formed November 30, 2026. The policies, EULA, and footer (`© 2026 KoiFlame Studios LLC`) use this name.
- **Court venue.** Disputes go to the state or federal courts in Deschutes County, Oregon, under Oregon law (`terms.html`).
- **Contact email.** `hello@koiflame.com` is the contact for privacy, legal, and copyright/DMCA (no `privacy@` or `copyright@` aliases). The mailbox is being set up as forwarding — confirm it actually forwards before you publish. It is listed on the pages without a placeholder.
- **Mailing address.** No street or home address is on the site. Contact sections use email only (the footer still says Redmond, Oregon). A PO box or registered-agent address is still needed for the DMCA agent block in `terms.html` (and for store listings later); do not use a home address.


- **FormSubmit activation.** The “Leave us a note” form on the home page sends messages through FormSubmit to `hello@koiflame.com`. The first real submission triggers a one-time activation email to that address. Click the link (it forwards to Yahoo) or notes will not be delivered. The privacy policy already names FormSubmit as the processor.

## 1. Still to fill in

| # | Item | Where it appears |
|---|------|------------------|
| 1 | **Effective date / last updated** (set at publish) | top of all four pages |
| 2 | **Email sign-up service.** The “Notify me” game launch signups now use **MailerLite** (named in the privacy policy; double opt-in, unsubscribe link in every email). Still open: the separate “Get updates” form on the home page (`FORM_ACTION` in `script.js` is empty, so it sends nothing), and checking MailerLite’s data location. The MailerLite forms include Google reCAPTCHA; consider mentioning that before publishing. | privacy |
| 3 | **Analytics decision.** GoatCounter is off (`GOATCOUNTER_CODE` empty in `script.js`). If you turn it on, confirm the privacy page's description matches its current settings. | privacy |
| 4 | **Third-party services / SDK list** for each game: crash reporting, analytics, backend/multiplayer service, sign-in provider (Apple/Google/Steam), ads (none planned), push notifications. The table in `privacy.html#sdks` is a placeholder. | privacy |
| 5 | **Game names** and a link to each, minimum age per game (draft assumes 13+), in-app path for account deletion | delete-account, terms, privacy |
| 6 | **Retention periods** (draft: crash logs 90 days, backups 35 days, contact mail 2 years, tax records 7 years, ban records 12 months, delete within 30 days) | privacy, delete-account |
| 7 | **DMCA designated agent** name, and a **PO box or registered-agent address** (do not use a home address). Email is `hello@koiflame.com`. Then register the agent with the U.S. Copyright Office (small fee). | terms |
| 8 | **Randomized purchases (loot boxes)?** If any game has them, disclose odds. | terms |

## 2. Decide (with your lawyer)

- **Arbitration / class-action waiver?** None included. Many studios add one once there are paying players.
- **Liability cap** (draft: greater of what the user paid in the last 12 months or $50) and the indemnity clause (can be dropped for consumers).
- **Whether the Oregon Consumer Privacy Act applies to you yet.** It has size/volume thresholds you likely don't meet today. The draft extends the rights voluntarily (cheap and simple). Same for CCPA/CPRA.
- **EU/UK users.** If you'll market to people in the EU/UK, you may need an EU/UK representative and a transfer mechanism; the draft only has a placeholder.
- **Children.** Drafted as 13+ and "not directed to children under 13" (COPPA). If a game will appeal to kids, you need a different approach (Apple Kids / Google Families policies, parental consent). Pick the age rating in each store to match.
- **Trademark.** Consider registering KoiFlame and the logo with the USPTO.
- **Chat / user content / voice.** Moderation policy and report/block features (Apple 1.2 requires filtering, reporting, and blocking for user-generated content).

## 3. Store and platform to-dos tied to these pages

- Put `https://koiflame.com/privacy.html` in App Store Connect, Google Play Console, and Steamworks, and inside each app (Settings or About). Also link Terms and EULA in-app.
- **Google Play:** enter `https://koiflame.com/delete-account.html` as the account-deletion URL in the Data safety form. The page must name the app/developer once you have a game name. Add an in-app deletion path too.
- **Apple:** in-app account deletion button is required if users can create accounts (guideline 5.1.1(v)). Revoke Sign in with Apple tokens on delete. The EULA page has Apple's required terms if you use a custom EULA; otherwise you can use Apple's standard EULA. Apple and Play listings may later want a business mailing address (PO box or registered agent — not a home address).
- Fill the Apple **App Privacy label** and the Google **Data safety** form from the final SDK list. They must match `privacy.html`.
- Ship an iOS privacy manifest (`PrivacyInfo.xcprivacy`) with SDKs.
- Register the **DMCA agent** with the U.S. Copyright Office (small fee) to get safe-harbor protection.
- **Steam:** the Steamworks agreement asks for a privacy policy URL and EULA info.
- If you collect no ad IDs and no cross-app tracking, you likely won't need App Tracking Transparency. Update the privacy page first if that changes.

## 4. Site facts checked

- No Google Fonts or other third-party requests in `index.html`, `404.html`, or the legal pages. Fonts are self-hosted. (The only external URL in the code is the optional GoatCounter script, which loads only if `GOATCOUNTER_CODE` is set.)
- The site sets no cookies of its own.
- The sign-up form sends nothing while `FORM_ACTION` is empty.

## 6. Web design business and Easy read (added)

- **Web design name.** The site presents web design as a service of KoiFlame Studios LLC, not a separate brand. If you later give the service its own business name, register it as an assumed business name (Oregon Secretary of State) and tell your lawyer so the Terms and Privacy Policy name it where needed.
- **Client work needs its own contract.** The site Terms cover site use, not paid web design projects. Have a short services agreement for web design clients (scope, payment, ownership of the finished site, hosting and update terms, photo/content rights, refunds).
- **Pricing** on `web-design.html` is filled in (site $350, Care plan $60/mo, social $100 or $150/mo, 25% bundle, add-ons from $50–$100). Recheck it if you change what you charge. The **portfolio** is still a placeholder.
- **Privacy policy** now mentions quote requests and web design inquiries and that the Easy read choice is saved in your browser's local storage on your device (not sent to us). No cookies were added.

## 5. Editing

The four pages were generated from `/workspace/koiflame-legal-build/gen.py` (outside the site folder; run `build_all.sh` there to rebuild the legal pages plus games/web-design pages). You can edit the HTML directly instead; if you re-run the generator it overwrites hand edits.
