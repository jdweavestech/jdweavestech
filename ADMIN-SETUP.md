# Dashboard setup

Your site has a password-protected dashboard at `/admin.html` for adding,
editing, reordering and deleting **Projects** and **Testimonials** — no code
required.

---

## 1. First login

Open `yoursite.com/admin.html`. The first time anyone visits, it asks you to
set a password. That password is hashed and saved as part of your site's
content — the same `content.json` your projects and testimonials live in — so
once you **publish** (step 3), that one password works from any browser or
device that loads the live site.

Until you publish it, it only works on the device you set it on. Changing the
password later (**Settings** tab) works the same way: it's a local draft until
you publish.

---

## 2. Editing content

The sidebar has four sections: **Projects**, **Testimonials**, **Publish** and
**Settings**.

**Adding and editing.** Use **+ Add project** / **+ Add testimonial** in the
toolbar, the dashed *Add* tile at the end of the list, or the pencil icon on
any card. Card controls appear when you hover a card, and are always available
when you tab to one.

**Reordering.** Drag a card by its handle (the six-dot icon), or use the up and
down arrows. Projects also have a table view — the icon beside the search box —
which is easier to scan and reorder once you have a lot of them.

**Finding things.** The search box filters by title, description and tags for
projects, and by name, role or quote for testimonials. Reordering is disabled
while a search is active, so an arrow never moves something you can't see.

**Images.** Choose **Image URL** to point at an image you already host, or
**Upload** to pick a file (or drag one onto the box). Uploads are resized and
embedded directly into `content.json`, so they publish with everything else and
need no separate image host. The dashboard tells you how much weight each one
adds — see the size warning below.

**NDA projects.** Flip the *Under NDA* switch and the project shows an NDA badge
on the live site and hides its live link.

**Drafts.** Every change is saved to this browser the moment you make it, so
closing the tab won't lose work. The pill in the top bar tells you whether
anything is unpublished. A draft lives only in **your** browser until you
publish it — visitors and your other devices won't see it. That includes
password changes.

To throw a draft away and go back to what's live, use **Settings → Discard
local draft**.

---

## 3. Publishing changes live

This is a static site — no server, no database — so "going live" means updating
the `assets/data/content.json` file your site reads from. Two ways, both under
the **Publish** tab.

### Option A — Publish to GitHub (recommended)

1. Create a **fine-grained personal access token** at GitHub → Settings →
   Developer settings → Personal access tokens → Fine-grained tokens. Scope it
   to just this one repository, with **Contents: Read and write**.
2. Fill in your GitHub username, repo name, branch (usually `main`) and file
   path, paste the token, and click **Save connection**.
3. Click **Publish live**. This commits the updated `content.json` straight to
   your repo; your host rebuilds automatically and changes go live in about a
   minute.

Owner, repo, branch and path are saved with your content, so they arrive
pre-filled on your other devices. **The token does not** — it's a real
credential, so it stays in that one browser's local storage, is only ever sent
to GitHub's API, and has to be pasted in again on each device you publish from.

### Option B — Manual export (works with any host)

Click **Download content.json**, replace `assets/data/content.json` in your
project with the downloaded file, and redeploy however you normally do.

---

## Watch the file size

The Publish tab shows how large `content.json` has grown against GitHub's
roughly 1 MB API limit. Uploaded images are embedded in that file, so the meter
is mostly tracking them.

- **Green** — fine.
- **Amber** — getting close. Consider switching the largest previews to
  external image URLs.
- **Red** — GitHub will probably reject the commit. Move some images out before
  publishing.

Manual export has no such limit, so it's always available as a fallback.

---

## A note on the password

The check runs entirely in the browser — there's no server to check against.
The password itself is never stored, only its SHA-256 hash, and that hash lives
inside your published `content.json`: the same public file your projects and
testimonials are already in.

That's enough to keep casual visitors out of your editing tool. It is **not**
server-side authentication — anyone who inspects your site's files can see the
hash. So don't use it to protect anything more sensitive than "please don't
mess with my portfolio content", and don't reuse a password from anywhere else.
