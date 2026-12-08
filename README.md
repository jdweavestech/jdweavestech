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
2. **At a glance**: role, experience, stack, availability and a resume download.
3. **What I bring to a project**: Speed, Craft and Independence, with animated covers.
4. **Pick your problem**: visitors choose a problem and get a matching "work ticket".
5. **Selected work**: the custom van builder, the peptide online store and the flight school.
   All three are under NDA, so they show the work without client names. On desktop the
   preview on the right follows the scroll; each row opens a case study with screenshots.
   A **View all projects** link leads to the Projects page.
6. **How I work with AI**: a pinned section that prints the workflow step by step.
7. **Ways to work together**.
8. **Experience**: intern, junior developer, then independent, plus grouped skills.
9. **Contact**: a form that adapts to clients, companies and recruiters.

**Projects page (`/projects`)**: every project as a card grid (one, two or three columns),
with the kind of work, tags and a link to the live site.

**Resume:** `public/resume/jom-dalisaymo-resume.pdf`, linked from the nav, At a glance and
Contact.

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
npm test           # tests for the editor's save checks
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
- **Content** lives in `data/content.json`. `data/content.ts` holds the TypeScript types and
  passes each section to the components. You can also edit the JSON by hand.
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

## Project structure

```
app/
    layout.tsx              Fonts, SEO metadata, preloader script, the html shell
    page.tsx                Home page section order and JSON-LD for search engines
    projects/page.tsx       The Projects page
    admin/                  Local content editor (dev only)
    api/admin/              Save and upload routes for the editor (dev only)
    globals.css             Design tokens, colour fields, type scale, base styles
    opengraph-image.tsx     Social preview image, generated from the content
    icon.svg, favicon.ico,  Browser and home screen icons (made by scripts/make-favicon.py)
    apple-icon.png
    robots.ts, sitemap.ts   SEO files (the editor is kept out of search)
components/
    Preloader/              Intro on the home page only
    Nav/                    Sticky bar, resume link, mobile menu (links back to / on other pages)
    Hero/  Glance/  Contribute/  ProblemPicker/  Workflow/  Together/  Experience/
    CaseStudies/            Selected work list, scroll-following preview, case study modal
    Projects/               Card grid for the Projects page
    Contact/                Adaptive, validated form that sends through Formspree
    Footer/
    ui/                     Button, Media (next/image), Reveal, Backdrop, highlights
data/
    content.json            ALL text, links and file paths
    content.ts              Types; passes each section to the components
lib/
    gsap.ts                 Registers GSAP plugins once, shared media queries
    events.ts               Lets any button open the contact form with the right audience
    admin/validate.ts       Save checks and upload file names for the editor (+ tests)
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
  content.
- `site.url` in the content must stay `https://jdweavestech.is-pinoy.dev`. It is used for the
  sitemap, robots file, canonical links and social previews.
