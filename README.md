# Jommel Dalisaymo — Portfolio

Personal portfolio and a small content dashboard that publishes to it. No framework, no build step, no server.

**Live:** [jdweavestech.is-pinoy.dev](https://jdweavestech.is-pinoy.dev/)

![Static site](https://img.shields.io/badge/static-no%20build%20step-B8442A)
![Vanilla JS](https://img.shields.io/badge/JavaScript-vanilla-191714)
![GSAP](https://img.shields.io/badge/GSAP-3.12.5-88CE02)

---

## Overview

Two pages that share one design system.

`index.html` is the public portfolio: hero, about, process, stack, selected work, testimonials, contact.

`admin.html` is a password-gated dashboard for editing the work and testimonials without touching code. Because the site is static, "publishing" means committing `assets/data/content.json` back to this repository through the GitHub contents API — the host then redeploys on its own. Manual JSON export covers any host where that isn't wanted.

The whole thing is deliberately dependency-light: three CDN libraries, three webfonts, and about 5,200 lines of hand-written CSS and JavaScript. Everything ships as-is; there is nothing to compile.

---

## Preview

| Public site | Dark theme |
|---|---|
| ![Hero section](docs/screenshots/home-hero.jpg) | ![Selected work in dark theme](docs/screenshots/home-work-dark.jpg) |

| Dashboard — projects | Dashboard — table view |
|---|---|
| ![Dashboard project grid](docs/screenshots/dashboard-projects.jpg) | ![Dashboard table view](docs/screenshots/dashboard-table.jpg) |

<details>
<summary>More screenshots</summary>

**Publish panel** — GitHub connection, payload size against the API's ~1 MB ceiling, and manual export.

![Publish panel](docs/screenshots/dashboard-publish.jpg)

**Mobile**

<img src="docs/screenshots/mobile-hero.jpg" width="320" alt="Portfolio hero on mobile">

</details>

---

## Features

### Public site

- Editorial layout on a shared type and spacing scale — fluid `clamp()` sizing from 320px up.
- Light and dark themes, following the system by default and remembered per visitor in `localStorage`.
- Work and testimonials rendered at runtime from `assets/data/content.json`, paginated with *Load more*.
- Project detail dialog with focus trapping, `Escape` to close, and focus returned to the card that opened it.
- NDA handling: flagged projects show a badge, hide the live link, and carry an explanatory note.
- Contact form posting to Formspree, with inline validation, a honeypot field, and results announced in an `aria-live` region.
- Skeleton placeholders sized to the real cards, so loading content shifts nothing.
- Graceful degradation: if a CDN is blocked or JavaScript fails, content still renders and the page still works.

### Dashboard

- Client-side password gate; only a SHA-256 hash is stored, and it travels inside the same `content.json` so one password works across devices once published.
- Full CRUD for projects and testimonials, with reordering by drag handle or arrow buttons.
- Live search across titles, descriptions and tags.
- Grid and table views for projects, with the choice remembered.
- Image handling with no image host: files are resized on a canvas and embedded as WebP (JPEG fallback) data URIs, with the resulting weight reported.
- Autosaving drafts — every edit lands in `localStorage` immediately, and a status pill shows whether anything is unpublished.
- One-click publish to GitHub, including a retry when the file SHA changes underneath the request.
- Payload meter tracking `content.json` against GitHub's ~1 MB API limit, with counts of embedded images.
- Manual `content.json` export for any other host.
- Password change and a *discard local draft* action.
- Empty, loading and error states throughout, including a guard against publishing an empty file over live content after a failed load.

---

## Tech stack

| | |
|---|---|
| Markup | HTML5, semantic landmarks, JSON-LD |
| Styling | CSS custom properties, Grid, Flexbox, `color-mix()`, container-free fluid type |
| Behaviour | Vanilla ES2017+ (async/await, `IntersectionObserver`, Web Crypto) |
| Animation | [GSAP 3.12.5](https://gsap.com/) + ScrollTrigger, [Lenis 1.1.13](https://github.com/darkroomengineering/lenis) |
| Dialogs | [SweetAlert2 11](https://sweetalert2.github.io/) |
| Forms | [Formspree](https://formspree.io/) |
| Publishing | GitHub REST API — contents endpoint |
| Type | Bricolage Grotesque, Instrument Sans, JetBrains Mono (Google Fonts) |
| Placeholder avatars | [DiceBear](https://www.dicebear.com/) |

No package manager, no bundler, no CSS preprocessor.

---

## Animation and interaction

Motion is used where it explains something, and skipped where it would only decorate.

- **Hero** — headline lines rise from a clipped mask on load; supporting content fades in behind them. Nothing is hidden behind a preloader, so the largest text paints immediately.
- **Scroll reveals** — ScrollTrigger fades sections in once, at 88% of the viewport. Elements only start hidden when JavaScript is present to bring them back (`html.js .reveal`).
- **Smooth scrolling** — Lenis, driven off the GSAP ticker so ScrollTrigger stays in sync. Native scrolling is the fallback.
- **Cursor companion** — a ring trails the pointer and names the action on elements carrying `data-cursor`. The native cursor is never hidden, and the whole thing is skipped on coarse pointers.
- **Magnetic buttons** — a subtle pull toward the pointer, with an elastic release.
- **Counters** — hero statistics count up once on entry, then settle on the exact value.
- **Marquee** — the group is cloned to twice the viewport width so the loop is seamless at any size, with masked edges.
- **Micro-interactions** — card lift and image scale on hover, a rust rule sliding into process rows, an arrow that rotates out of its box, hamburger morphing to a close icon.

`prefers-reduced-motion: reduce` disables smooth scrolling, the cursor, the marquee and every entrance animation, and reveals all content immediately.

---

## SEO

- Unique title and meta description; canonical URL.
- Open Graph and Twitter/X card metadata with a purpose-built 1200×630 share image.
- JSON-LD: `Person`, `WebSite` and `ProfilePage` in the document head; `ItemList` of projects and `Review` entries injected once `content.json` has loaded, so the client-rendered sections are described too — all of it generated from real content.
- `sitemap.xml` with image annotations, and a `robots.txt` that **allows** `assets/data/content.json`. That matters: the Work and Testimonials sections are fetched at runtime, so blocking the file would leave crawlers rendering empty sections.
- One `<h1>` per page and a heading outline that never skips a level.
- Semantic landmarks — `header`, `nav`, `main`, `section[aria-labelledby]`, `aside`, `footer`.
- `admin.html` is `noindex, nofollow, noarchive` and disallowed in `robots.txt`.

---

## Accessibility

- Skip link to the main content.
- A single visible focus ring on every interactive element, never suppressed.
- Focus trapping in the project dialog, both editor sheets, and the mobile drawer, with focus restored on close.
- `Escape` closes any open dialog, drawer or sheet.
- Dashboard navigation is a proper `tablist` with arrow, `Home` and `End` key support.
- Project cards are a single tab stop: an `<article>` with real headings and a full-cover button, rather than interactive content nested inside a button.
- Form errors are tied to inputs with `aria-describedby` and `aria-invalid`; submission results are announced through `role="status"`.
- Decorative images carry empty `alt`; icons are `aria-hidden`; the star rating exposes its value as text.
- Body and heading colours meet WCAG AA against both themes.
- Full `prefers-reduced-motion` support.

---

## Performance

- No preloader. Content paints on first render instead of waiting on a fake progress bar.
- All scripts `defer`red; no render-blocking JavaScript.
- SweetAlert2 is fetched on the public page only after a message sends successfully — never on the critical path.
- The portrait ships as responsive WebP with JPEG fallbacks at 640/960/1160px, down from a single 2.4 MB PNG to about 18 KB at the size actually rendered.
- `content.json` is fetched with normal HTTP caching on the public page, so repeat visits reuse it; the dashboard uses `no-store`, where freshness matters.
- Explicit `width`/`height` and `aspect-ratio` on every image container, plus skeletons that match the real cards — layout shift stays near zero.
- Below-the-fold images are `loading="lazy" decoding="async"`.
- Fonts are limited to the weights in use, with `display=swap` and preconnects.
- Animation is confined to `transform` and `opacity`.

---

## Responsive support

Breakpoints at 1080, 960, 900, 720, 620 and 480px.

The public navigation collapses into a full-screen drawer below 900px; the dashboard sidebar becomes an off-canvas drawer below 960px, and editor sheets dock to the bottom of the screen below 620px. Project and table layouts reflow to single column, and the table scrolls horizontally inside its own container rather than the page.

---

## Project structure

```text
.
├── index.html                  Public portfolio
├── admin.html                  Content dashboard
├── robots.txt
├── sitemap.xml
├── site.webmanifest
├── ADMIN-SETUP.md              Dashboard setup and publishing guide
├── assets/
│   ├── css/
│   │   ├── style.css           Design tokens, primitives, public site
│   │   └── admin.css           Dashboard shell, layered on the same tokens
│   ├── js/
│   │   ├── script.js           Theme, motion, nav, content rendering, dialog, form
│   │   └── admin.js            Auth, CRUD, drafts, image handling, publishing
│   ├── data/
│   │   └── content.json        Projects, testimonials, settings, password hash
│   └── images/
│       ├── jom_pic.png         Source portrait
│       ├── jom_pic-{640,960,1160}.{webp,jpg}
│       ├── og-image.jpg        1200×630 share card
│       └── favicon/
└── docs/screenshots/           README images only
```text

`style.css` is the single source of truth for colour, type, spacing, radii, shadow and motion tokens. `admin.css` sets no colours of its own — it consumes the same variables, which is why both pages change theme together.

---

## Running it locally

There are no dependencies to install and nothing to build. Serve the folder over HTTP — not `file://`, because the pages `fetch()` `content.json`:

```bash
git clone https://github.com/jdweavestech/jdweavestech.git
cd jdweavestech

python3 -m http.server 8000
# or
npx serve .
```text

Then open <http://localhost:8000>. The dashboard is at <http://localhost:8000/admin.html>.

### npm scripts

None. There is no `package.json`; the source in this repository is exactly what is served.

### Environment variables

None. The one credential involved — a GitHub personal access token — is entered in the dashboard's Publish panel and kept in that browser's `localStorage`. It is never written into `content.json`, never committed, and is only ever sent to `api.github.com`. It has to be pasted in again on each device you publish from.

---

## Build and deployment

The build is the repository. Push, and the host serves it.

The site is deployed from this repo to a static host at [jdweavestech.is-pinoy.dev](https://jdweavestech.is-pinoy.dev/). Any static host works — GitHub Pages, Netlify, Vercel, Cloudflare Pages — provided it serves from the repository root so the absolute asset paths (`/assets/...`) resolve.

### Publishing content changes

1. Create a fine-grained personal access token scoped to this repository with **Contents: read and write**.
2. In the dashboard, open **Publish**, fill in owner, repository, branch and file path, paste the token, and save the connection.
3. Edit projects and testimonials. Every change autosaves as a local draft.
4. Press **Publish live**. The dashboard commits `assets/data/content.json`, the host redeploys, and the change is live in about a minute.

Owner, repository, branch and path publish along with the content, so they arrive pre-filled on other devices. The token does not.

Full walkthrough, including the manual-export route: [ADMIN-SETUP.md](ADMIN-SETUP.md).

---

## Customisation and maintenance

**Colour and type.** Every visual decision is a custom property in the `:root` and `html.dark` blocks at the top of `assets/css/style.css`. Changing `--accent` restyles buttons, links, focus rings, badges and the dashboard together. `--rail`, `--gutter` and the `--s-*` scale control layout width and rhythm.

**Copy.** Hero, about, process and stack are written directly into `index.html` — they change rarely enough that a CMS would be overhead. Work and testimonials belong in the dashboard.

**Adding a section.** Give it an `id`, an `aria-labelledby` heading, and a nav entry; the scroll-spy picks it up automatically from the nav links.

**Watch the payload.** Uploaded images are embedded in `content.json`, and GitHub's contents API rejects files much over 1 MB. The Publish panel meters this. If it turns amber, move the largest previews to external image URLs.

**A note on the password gate.** It runs entirely in the browser and the hash lives in a public file. It keeps casual visitors out of the editing tool; it is not authentication. Don't reuse a password from anywhere else, and don't put anything behind it that would matter if it leaked.

---

## Credits

Type by [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque), [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) and [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono). Animation by [GSAP](https://gsap.com/) and [Lenis](https://github.com/darkroomengineering/lenis). Dialogs by [SweetAlert2](https://sweetalert2.github.io/). Form delivery by [Formspree](https://formspree.io/). Placeholder avatars by [DiceBear](https://www.dicebear.com/).

Project screenshots are of client work; some of it sits under NDA and is generalised accordingly.

---

## License

No licence file is currently included, so the default applies: all rights reserved. The code is public to read and to hire from, not to redistribute. If you want it to be reusable, add a `LICENSE` file and say so here.

---

## Contact

**Jommel Dalisaymo** — freelance web developer, Zambales, Philippines. Remote worldwide.

- [jdalisaymo.10@gmail.com](mailto:jdalisaymo.10@gmail.com)
- [github.com/jdweavestech](https://github.com/jdweavestech)
- [LinkedIn](https://www.linkedin.com/in/jommel-dalisaymo-94b21414b/)
