# jdweavestech: "Bring me a problem"

The portfolio of Jom Dalisaymo, a remote web developer: front-end focused, full-stack capable.

**Live site:** [jdweavestech.is-pinoy.dev](https://jdweavestech.is-pinoy.dev)

Built with Next.js (App Router), React, TypeScript and CSS Modules, animated with GSAP and
ScrollTrigger, and hosted on Vercel. Every piece of text, every link and every image path lives
in **`data/content.json`**, and it is edited in a local editor at **`/admin`**.

---

## What's on the site

**Home page (`/`)**, in order:

1. **Hero**: headline, portrait and the giant name wordmark, after a short preloader.
2. **At a glance**: role, experience, stack, AI tools, availability and a resume download.
3. **What I bring to a project**: Speed, Craft and Independence, with animated covers.
4. **Pick your problem**: visitors choose a problem and get a matching "work ticket".
5. **Selected work**: the custom van builder, the peptide online store and the flight school.
   All three are under NDA, so they show the work without client names. On desktop the
   preview on the right follows the scroll; each row opens a case study with screenshots.
   A **View all projects** link leads to the Projects page.
6. **How I work with AI**: a pinned section that prints the workflow step by step, then the
   AI tools I use and what each is for.
7. **Ways to work together**.
8. **Experience**: intern, junior developer, then independent, plus grouped skills.
9. **Contact**: a form that adapts to clients, companies and recruiters.

**Projects page (`/projects`)**: every project as a card grid (one, two or three columns),
with the kind of work, tags and a link to the live site.

**Resume:** `public/resume/jom-dalisaymo-resume.pdf`, linked from the nav, At a glance and
Contact.

**On every page:**

- **Languages:** English at `/`, Spanish at `/es`, German at `/de`, French at `/fr` and Japanese
  at `/ja` (and `/es/projects` and so on). The picker sits in the nav, and in the mobile menu.
- **Ask about Jom:** a chat button in the corner that answers questions from the site's own
  content. See [Assistant](#assistant).
- **Cursor:** on a mouse or trackpad, a small blue square follows the pointer and four corner
  marks frame whatever you can click. It turns off on touch screens, with reduced motion and
  in the editor.

---

## Run it locally

You need Node.js 22.18 or newer (Next.js itself needs 20.9; the tests use Node's built-in
TypeScript support).

```bash
npm install
npm run dev        # http://localhost:3000, with hot reload
```

Other commands:

```bash
npm run build      # production build
npm run start      # serves the production build on http://localhost:3000
npm run typecheck  # TypeScript only
npm test           # tests for the editor's save checks and the assistant
```

---

## Edit the content

1. Run `npm run dev` and open **http://localhost:3000/admin**.
2. Pick a section, change the text, add, remove or reorder list items, or upload images.
3. Press **Save** (or Ctrl+S / Cmd+S). Open the site in another tab to see the change.
4. Commit and push. Vercel rebuilds the site, and the new `data/content.json` and any files in
   `public/uploads/` go live.

How it works:

- **Local only.** The editor and its API (`/api/admin/*`) only exist under `npm run dev`. On the
  live site they return 404, so there is no login to manage and nothing to attack. Vercel's
  file system is read-only anyway, which is why you edit locally and push.
- **Content** lives in `data/content.json` (English) and `data/locales/es.json`, `de.json`,
  `fr.json` and `ja.json`. `data/content.ts` holds the TypeScript types and picks the file for
  each language. You can also edit the JSON by hand.
- **Languages.** The **Language** menu at the top of the editor switches the file you edit.
  The files are separate copies, so a change in English does not reach the other languages:
  make the same change in each one (see [Languages](#languages)).
- **Safe saves.** Before saving, the editor checks that the structure still matches (no missing
  fields, no text where a list should be). If something is wrong, nothing is written and you
  see what to fix. Every save first copies the previous version to `data/.backups/` (the last
  20 are kept; the folder is not committed).
- **Images** you upload go to `public/uploads/` (JPG, PNG, WebP, AVIF or SVG, up to 8 MB), and
  their width and height are filled in for you. Write alt text for each one. Files you stop
  using are not deleted automatically.

### Common edits

| To change | Editor section | In `content.json` |
| --- | --- | --- |
| Name, email, social links, site URL | Site and SEO | `site` |
| Resume file | Site and SEO | `site.resume.href` (or replace the PDF, same name) |
| Selected work on the home page | Case studies | `caseStudies.items` |
| Mark a project as under NDA | Case studies | `caseStudies.items[].nda` |
| Projects page cards | Projects page | `projects.items` |
| Experience and skills | Experience and skills | `experience.timeline`, `experience.skills` |
| Contact form text and email service | Contact form | `contact` |
| AI tools list | How I work with AI | `workflow.tools` |
| Assistant greeting and suggested questions | Assistant | `assistant` |

### Recommended image sizes

| Slot | Ratio | Size |
| --- | --- | --- |
| Portrait (hero) | 4:5 | 960 x 1200 |
| What I bring covers | 1:1 | 1000 x 1000 |
| Case study screenshots | 16:10 | 1600 x 1000 |
| Projects page cards | about 1.9:1 | 1400 x 728 |

Photos are resized and converted to AVIF or WebP automatically by `next/image`. SVGs are
served as they are.

---

## Contact form

Messages are sent with **Formspree** to the form at `https://formspree.io/f/xpqvjapp`, the same
form the previous site used. The address is `contact.formEndpoint` in the *Contact form*
section.

- The form checks every field on the page before sending, then posts the message as form data
  and waits for Formspree's reply.
- The email you receive is labelled by question ("What do you need", "When do you need it"),
  and its subject names the visitor type and their name, such as "Client enquiry from Ana".
- A hidden `_gotcha` field catches spam bots.
- While sending, the button shows "Sending...". If the send fails, the visitor sees an error
  with your email address so they can write directly.
- If `formEndpoint` is left empty, the form falls back to opening the visitor's email app with
  the message filled in.

Formspree may only accept messages from your live domain, so a test from localhost can fail
even when the live form works.

---

## Languages

Each language is a full copy of the content: `data/content.json` is English, and
`data/locales/{es,de,fr,ja}.json` are translated from it. The pages, sitemap and `hreflang`
links are built for every language at build time, and each page sets its own `lang`.

- **When you change text**, change it in every language (the editor's Language menu). A new
  project or job has to be added to each file too.
- **Keep these as they are** when translating: ids, links, file paths, email addresses, the
  `audience` and `type` values, `{placeholders}` such as `{label}` and `{tech}`, and the
  `==highlight==` marks around words.
- **To add a language**, add its code to `LOCALES` and its name to `LOCALE_NAMES` in
  `data/locales.ts`, copy `content.json` to `data/locales/<code>.json`, translate it, and import
  it in `data/content.ts`.

---

## Assistant

The **Ask about Jom** button opens a small chat. It only answers from the site's content, in the
visitor’s language, and puts buttons under each answer that jump to the matching section (or
to the Projects page, or download the resume). If the site doesn't cover a question, it says so
and offers the contact form instead of guessing. The button names are under **Assistant →
Sections** in the editor. A floating back-to-top button sits above the chat button once the
visitor scrolls down.

It has two modes:

- **Free (default).** With no setup it matches the question against the content and replies
  with the best facts. Nothing leaves your server and it costs nothing. It handles direct
  questions well ("Is he available?", "Has he built Shopify stores?"), but not open-ended ones.
- **Claude.** Add an `ANTHROPIC_API_KEY` environment variable in Vercel (**Settings →
  Environment Variables**) and redeploy, and Claude answers instead, in full sentences, using
  only the site's content. If the API fails or refuses, the free answer is used. The model is
  `claude-opus-5-5`; set `ASSISTANT_MODEL` to use another one, such as `claude-haiku-5-5`,
  which costs less. Each visitor can ask 20 questions every 10 minutes. Set a monthly spend
  limit in the Anthropic Console so a busy day can't run up a bill.

The code is in `components/Assistant/` (the panel), `app/api/assistant/route.ts` (the endpoint)
and `lib/assistant/knowledge.ts` (turns the content into facts, and the free mode).

---

## Project structure

```
app/
    layout.tsx              Fonts, SEO metadata, preloader script, cursor, the html shell
    page.tsx                English home page
    projects/page.tsx       English Projects page
    [lang]/                 The same two pages in Spanish, German, French and Japanese
    api/assistant/          The assistant's endpoint
    admin/                  Local content editor (dev only)
    api/admin/              Save and upload routes for the editor (dev only)
    globals.css             Design tokens, colour fields, type scale, base styles
    opengraph-image.tsx     Social preview image, generated from the content
    icon.svg, favicon.ico,  Browser and home screen icons (made by scripts/make-favicon.py)
    apple-icon.png
    robots.ts, sitemap.ts   SEO files (the editor is kept out of search)
components/
    pages/                  Home and Projects pages for any language, with JSON-LD
    Preloader/              Intro on the home page only
    Nav/                    Sticky bar, language picker, resume link, mobile menu
    Assistant/              The Ask about Jom chat panel
    Hero/  Glance/  Contribute/  ProblemPicker/  Workflow/  Together/  Experience/
    CaseStudies/            Selected work list, scroll-following preview, case study modal
    Projects/               Card grid for the Projects page
    Contact/                Adaptive, validated form that sends through Formspree
    Footer/
    ui/                     Button, Media (next/image), Reveal, Backdrop, highlights, Cursor
data/
    content.json            ALL text, links and file paths (English)
    locales/                The same content in es, de, fr and ja
    content.ts              Types; picks the content for each language
    locales.ts              Language codes and names
lib/
    gsap.ts                 Registers GSAP plugins once, shared media queries
    events.ts               Lets any button open the contact form with the right audience
    admin/validate.ts       Save checks and upload file names for the editor (+ tests)
    assistant/knowledge.ts  Content as facts for the assistant, and its free mode (+ tests)
    i18n.ts                 Page addresses, canonical and hreflang links per language
public/
    images/                 Section images, NDA covers and projects/ screenshots
    uploads/                Images uploaded through the editor
    resume/                 The resume PDF
scripts/
    make-favicon.py         Draws the JD_ icon set
    make-bring-covers.py    Draws the animated What I bring covers
    make-placeholders.mjs   Recreates the placeholder SVGs if they are deleted
```

---

## Design system

All tokens are in `app/globals.css`.

| Role | Value |
| --- | --- |
| Dirty white (light ground) | `#E9E8E3` |
| Near black (dark ground) | `#171717` |
| Paper (slips and sheets) | `#F7F7F4` |
| Blue (highlights only) | `#1E50FF` (light blue on dark: `#5585FF`) |
| Display face | Big Shoulders 800 |
| Text face | IBM Plex Sans 400 and 600 |

The icon is "JD" in off-white on near black, with a blue cursor bar under the J.

Each section sets one of three colour fields with a class: `field-light`, `field-dark` or
`field-paper`. Components only read meaning-based names such as `var(--bg)`, `var(--ink)`,
`var(--soft)` and `var(--accent)`, so a section can change field, or the whole palette can
change in `app/globals.css`, without touching any component.

House rules followed throughout: px units only (no rem, em, vw, vh or clamp), 4-space
indentation, square corners, no gradients, no shadows on resting elements, no skill bars or
emojis. Icons come from one set only: Phosphor.

---

## Motion

- **Preloader:** three everyday problems are struck through in blue, "Bring me a problem."
  lands, then the screen splits open. It only plays on the home page, and not when the visitor
  arrives at a section link such as `/#contact`. It leaves when the page has loaded, never
  before 1.15 s and never after 2.6 s. Save-Data, 2G connections and reduced motion skip it.
  The timing lives in `PRE_PAINT_SCRIPT` in `app/layout.tsx`.
- **Highlights:** wrap words in `==double equals signs==` anywhere in the content. In headings
  they turn blue; in body text a blue marker stroke draws in under them on scroll.
- **Background graphics:** each section has a faint drafting-table backdrop
  (`components/ui/Backdrop.tsx`). Change a section's pattern with its `variant` prop.
- **What I bring covers:** each cover is an SVG with its own six-second loop. With reduced
  motion they show their final frame.
- **Selected work:** on desktop the preview switches as each row passes the middle of the
  screen, in both scroll directions; hovering still works too.
- **How I work with AI:** on screens at least 1024px wide and 800px tall the section pins
  while the workflow prints step by step. Smaller screens get a simple reveal.

Every animation goes through `gsap.matchMedia()` and `useGSAP`, so it is cleaned up when a
component unmounts. With `prefers-reduced-motion: reduce` there is no travel or pinning, and
all content is shown immediately.

---

## Accessibility

- Skip link, visible focus rings, semantic landmarks and one `h1` per page.
- Tabs with arrow-key, Home and End support. Problem picker and audience switch use native
  radio buttons.
- The case study modal uses the native `<dialog>`: focus moves in, stays inside, Esc closes it,
  and focus returns to the row that opened it.
- Form fields have labels, inline errors linked with `aria-describedby`, and an error summary
  that receives focus. Send errors are announced.
- Colour contrast meets WCAG AA for all text.
- Layout checked at 375px, 768px and 1440px with no horizontal overflow.

---

## Deploy

The site deploys from this repository on Vercel, and the domain
`jdweavestech.is-pinoy.dev` is attached to that Vercel project, so pushing to the main branch
updates the live site.

- `vercel.json` tells Vercel this is a Next.js app, and it overrides the dashboard settings.
  Without it, a project first set up for a plain HTML site serves only the `public` folder,
  and every page returns 404. Keep **Settings → Build and Deployment → Framework Preset** on
  **Next.js** as well.
- No environment variables are needed: the Formspree address is public and lives in the
  content. `ANTHROPIC_API_KEY` (and optionally `ASSISTANT_MODEL`) only switch the assistant
  to Claude; see [Assistant](#assistant).
- `site.url` in the content must stay `https://jdweavestech.is-pinoy.dev`. It is used for the
  sitemap, robots file, canonical links and social previews.
