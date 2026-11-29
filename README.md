# Khmer Traditional Wedding Website

A fast, zero-dependency, bilingual (**Khmer default + English**) static wedding invitation website featuring traditional Khmer ornamental motifs (`ក្បាច់ខ្មែរ`), responsive mobile-first layout, `.ics` calendar export, Google Maps integration, Formspree-ready RSVP and Guestbook forms, and KHQR digital gift display.

## Project Structure

```text
.
├── index.html          # Main semantic single-page wedding site
├── 404.html            # Custom bilingual 404 page
├── css/
│   ├── tokens.css      # Color palette, spacing, and typography CSS variables
│   ├── base.css        # Responsive layout, navigation, sections, and forms
│   ├── patterns.css    # Khmer SVG pattern styling and gold invitation frames
│   └── animations.css  # 60fps animations, SVG stroke-draw, reduced-motion support
├── js/
│   ├── i18n.js         # Loads i18n/km.json & i18n/en.json without localStorage
│   ├── animations.js   # IntersectionObserver reveals, parallax, petals, music toggle
│   └── main.js         # Section rendering, countdown, .ics download, lightbox, forms
├── i18n/
│   ├── km.json         # Khmer text & event configuration (default)
│   └── en.json         # English text & event configuration
├── assets/
│   └── patterns.svg    # Reusable SVG <symbol> library (Kanok, Lotus, Angkor, Apsara, Naga)
└── images/
    ├── hero/           # couple-hero.webp, couple-story.webp
    ├── gallery/        # gallery-1.webp .. gallery-6.webp
    ├── qr/             # aba-qr.webp
    ├── og-preview.jpg  # 1200x630 Open Graph preview image
    └── favicon.svg     # Lotus wedding favicon
```

---

## 1. How to Edit Text, Dates, Maps, and Form Endpoints

All visible copy and event settings live in two JSON files:
- [`i18n/km.json`](i18n/km.json) (Khmer — default language)
- [`i18n/en.json`](i18n/en.json) (English)

Update both files symmetrically:
1. **Couple names & story:** Edit `hero`, `story`, `party`, and `footer`.
2. **Wedding date & countdown:** Update `config.weddingDateIso` and `config.weddingEndIso` using ISO-8601 format with Cambodia timezone offset (`+07:00`), e.g. `"2027-05-01T07:00:00+07:00"`.
3. **Venue & Google Maps:** Update `config.mapDirectionsUrl`, `config.mapEmbedUrl`, and `venue` text.
4. **RSVP & Guestbook forms:**
   - Create two free forms on [Formspree](https://formspree.io/) (or swap `method="POST"` / `data-netlify="true"` for Netlify Forms).
   - Replace `YOUR_RSVP_FORM_ID` and `YOUR_WISHES_FORM_ID` inside `config.rsvpEndpoint` and `config.wishesEndpoint` in **both** JSON files.
5. **Social sharing tags:** Update `<title>`, `<meta name="description">`, and the `og:*` tags in `index.html` (and set `og:image` to your full `https://yourdomain.com/images/og-preview.jpg` URL once deployed).
6. **Optional background music:** `config.audioRange` (`assets/{n}.mp3`, `start: 1`, `end: 15`) randomly shuffles through `assets/1.mp3`–`assets/15.mp3` and picks a new track when each song ends. When adding more numbered songs (e.g. `16.mp3`–`20.mp3`), just update `"end"` in `i18n/km.json` and `i18n/en.json`. You can also use `config.audioPlaylist`, `config.audioSrc`, or `config.youtubeVideoId`. If all are empty, the toggle plays a gentle built-in Web Audio pentatonic chime.

---

## 2. How to Replace Photos & QR Image

Replace the placeholder images while keeping the same filenames (or update paths in `i18n/*.json`):
- **Hero portrait:** `images/hero/couple-hero.webp` (recommended `900×1100` WebP)
- **Our Story photo:** `images/hero/couple-story.webp` (recommended `800×600` WebP)
- **Gallery photos:** `images/gallery/gallery-1.webp` through `gallery-6.webp` (`800×600` WebP; add more entries to `gallery.items` in both JSON files if needed)
- **Bank KHQR code:** `images/qr/aba-qr.webp` (`600×600` WebP) and update `config.bankAccountNumber` & `gift.accountHolder`
- **Social preview card:** `images/og-preview.jpg` (`1200×630` JPG or PNG)

---

## 3. How to Change Colors & Fonts

Open [`css/tokens.css`](css/tokens.css) and adjust the CSS custom properties inside `:root`:
- `--color-gold`: `#C9A24B`
- `--color-crimson`: `#7A1F2B`
- `--color-ivory`: `#FBF6EA`
- `--color-accent`: `#1B4332` (dark emerald green; swap to `#162447` for deep navy)

Keep `--color-ink`, `--color-ink-muted`, and `--color-gold-dark` dark enough for WCAG AA text contrast on light ivory backgrounds.

---

## 4. Local Preview & Deployment

Because `js/i18n.js` loads JSON via `fetch()`, preview locally using any static HTTP server rather than `file://`:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

### Deploy (No Build Step Needed)
- **GitHub Pages:** Push the repository to GitHub, then go to **Settings → Pages → Deploy from a branch** (`main` / `/ (root)`).
- **Netlify:** Drag and drop the folder in Netlify Drop, or connect the Git repository with an empty build command and publish directory `.`.
- **Cloudflare Pages:** Connect the Git repository with framework preset **None**, empty build command, and build output directory `/`.
