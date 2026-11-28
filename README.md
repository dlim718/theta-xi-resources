# Theta Xi Resources

A private, mobile-friendly links page for the chapter. Only verified
**@gttx.org Google Workspace** accounts can sign in.

- **Stack:** Node.js 22 + Express, server-rendered HTML, no client-side JavaScript.
- **Hosting:** [Render](https://render.com) (free tier works; config in `render.yaml`).
- **Auth:** Google sign-in (OAuth 2.0 / OpenID Connect), checked on the server.

---

## 1. Updating the resource list

All buttons come from **`resources.json`**. Edit it, commit, and push; Render
redeploys automatically in a minute or two.

```json
{
  "title": "Course Compare",
  "description": "Compare courses side by side.",
  "url": "https://docs.google.com/spreadsheets/d/XXXX/edit"
}
```

- Leave `"url": ""` to show a greyed-out **Link coming soon** widget.
- `"size"` sets the widget size on the dashboard: `"small"` (default), `"wide"`
  (two columns) or `"large"` (two by two). A `"large"` link becomes the blue
  featured widget.
- `"widget": "gpa"` turns a resource into the built-in GPA calculator, with
  its `url` as the "Full GPA sheet" button.
- Each section can set an `"icon"` for the sidebar: `book`, `home`, `briefcase`,
  `archive`, `star` or `folder`.
- Links must start with `https://`.
- To add a new resource, copy a `{ ... }` block into a section's `"resources"` list
  (mind the commas between blocks).
- To add a section, add `{ "title": "...", "description": "...", "resources": [] }`
  to `"sections"`. An empty section shows **Coming soon.** (or your own text via
  `"emptyMessage"`). **Internships** and **Past tests** are already set up this way.
- Run `npm test` before pushing: it checks that the file is valid and that no
  required resource has gone missing.

### Logos

The site uses a typographic ΘΞ monogram and a "Georgia Tech" wordmark until you
add official logo files. To use official artwork, put the files here, using these
exact names (SVG preferred; PNG or WebP also work), then restart or redeploy:

```
public/brand/theta-xi-logo.svg        shown in the header and on the sign-in page
public/brand/georgia-tech-logo.svg    replaces the "Georgia Tech" text
```

- **Theta Xi:** get the approved files from Theta Xi national's brand guidelines or
  your chapter advisor, rather than copying them off a webpage. A transparent
  logo that reads well on dark blue works best.
- **Georgia Tech:** GT controls how student organizations use its logos, and they
  usually need approval. Check with Student Engagement or the GT brand office
  before adding it. The text wordmark is fine without approval.

Files in `public/` are publicly downloadable, which is fine for logos.

Each card's icon and label (Drive folder, Google Doc, Google Sheet, Google Form,
or the website name) are worked out from the link automatically.

---

## 2. How access is enforced

| Layer | What it does |
| --- | --- |
| Google consent screen set to **Internal** | Google itself refuses sign-in from accounts outside the gttx.org Workspace. |
| Server-side token check (`src/auth.js`) | After Google redirects back, the server verifies the ID token's signature, audience, issuer and expiry, then requires `email_verified: true`, `hd: "gttx.org"` (Workspace accounts only; a personal Google account using a gttx.org address has no `hd`) and an `@gttx.org` email. |
| Gate on every route (`src/app.js`) | Every page except `/login`, `/auth/*`, `/healthz`, `/robots.txt` and `/static/*` (CSS and icon only) requires a valid session. Unknown URLs also redirect to sign-in, so nothing leaks. The resource list never leaves the server unless you're signed in. |
| Session cookie | Signed (tamper-proof), `HttpOnly`, `SameSite=Lax`, and in production `Secure` with a `__Host-` prefix. Expiry is enforced on the server (`SESSION_MAX_AGE_HOURS`, default 7 days). |
| Sign-in flow | `state` (CSRF), `nonce` (replay) and PKCE are all checked; each sign-in attempt is single-use and expires after 10 minutes. |
| Headers | Strict CSP, HSTS, `no-referrer`, `noindex`, `Cache-Control: no-store` on private pages. |

`npm test` runs 41 tests covering these rules, including rejected personal
accounts, other domains, lookalike domains, forged cookies and replayed callbacks.

> **Removing someone:** suspend or delete their gttx.org account in Google Admin.
> They can't sign in again, but a browser that's already signed in keeps access
> until its session expires (up to `SESSION_MAX_AGE_HOURS`). To sign **everyone**
> out immediately, change `SESSION_SECRET` in Render and redeploy.

---

## 3. Google sign-in setup (one time)

Do this signed in as a **gttx.org Workspace admin**, or ask one to do it.

1. Go to <https://console.cloud.google.com/> and create a project, for example
   `theta-xi-resources`. Make sure the project's organization is **gttx.org**.
2. Open **Google Auth Platform** (APIs & Services > OAuth consent screen) and click **Get started**.
   - App name: `Theta Xi Resources`. Support email: a chapter address.
   - **Audience: Internal.** This is the key setting that limits sign-in to gttx.org.
     (If you only see "External", the project isn't under the gttx.org organization. Fix that first.)
   - Contact email: a chapter address. Finish.
3. **Data Access** > Add scopes: `openid`, `.../auth/userinfo.email`,
   `.../auth/userinfo.profile`. (No sensitive scopes, so no Google review needed.)
4. **Clients** > **Create client** > Application type **Web application**.
   - Name: `Theta Xi Resources web`.
   - **Authorized redirect URIs.** Add all you'll use:
     - `http://localhost:3000/auth/google/callback` (local testing)
     - `https://theta-xi-resources.onrender.com/auth/google/callback` (your Render URL)
     - `https://resources.gttx.org/auth/google/callback` (custom domain, if you add one)
   - Leave "Authorized JavaScript origins" empty. Click **Create**.
5. Copy the **Client ID** and **Client secret**. Keep the secret out of git, chat
   and email; you'll paste it straight into `.env` and Render.

The redirect URI must match `BASE_URL` + `/auth/google/callback` exactly. The
server prints the URI it's using when it starts.

---

## 4. Run locally

Requires Node.js 22.9 or newer.

```bash
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
# Generate a session secret and paste it into .env as SESSION_SECRET:
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
# Fill in GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env
npm test
npm run dev                 # http://localhost:3000
```

`.env` is ignored by git. The app refuses to start if any secret is missing.

---

## 5. Deploy to Render

1. Push this folder to a **private** GitHub repository:
   ```bash
   git add .
   git status                 # confirm .env is NOT listed
   git commit -m "Initial site"
   git remote add origin https://github.com/<your-org>/theta-xi-resources.git
   git push -u origin main
   ```
2. In Render: **New > Blueprint**, connect GitHub, and select the repo. Render reads
   `render.yaml` and asks for:
   - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`: from step 3.
   - `BASE_URL`: `https://theta-xi-resources.onrender.com` for now (use the exact
     URL Render shows for the service).

   `SESSION_SECRET` is generated automatically.
3. Wait for the deploy, open the URL, and sign in with a gttx.org account. Then
   try a personal Gmail account to confirm you see **Access denied**.

**Free vs paid:** the free plan sleeps after 15 idle minutes, so the first visit
after that takes about 30–60 seconds. The Starter plan (about $7/month) stays
awake. Change `plan:` in `render.yaml` or in the dashboard.

Any later push to `main` redeploys automatically.

---

## 6. Custom domain (for example `resources.gttx.org`)

1. Render > your service > **Settings > Custom Domains > Add**: `resources.gttx.org`.
2. Wherever gttx.org's DNS is managed (Google Domains/Squarespace, Cloudflare,
   Namecheap, etc.), add the record Render shows, normally:

   | Type | Name | Value |
   | --- | --- | --- |
   | CNAME | `resources` | `theta-xi-resources.onrender.com` |

   If you use Cloudflare, set the record to **DNS only** (grey cloud) until Render
   shows the domain as verified.
3. Click **Verify** in Render. It issues an HTTPS certificate automatically.
4. Update `BASE_URL` in Render to `https://resources.gttx.org` and save. This redeploys.
5. Make sure `https://resources.gttx.org/auth/google/callback` is in the Google
   client's **Authorized redirect URIs** (section 3, step 4).

Don't add a record that changes the root `gttx.org` or its MX records; that
would break chapter email.

---

## 7. Restrict the linked Google Drive files separately

**This site only hides the links. It cannot protect the files they point to.**
If a Doc, Sheet or Form is set to "Anyone with the link", anyone who gets the URL
(forwarded, screenshotted, browser history) can open it without visiting this
site. Lock down each file in Google Drive itself:

**Docs, Sheets, Slides, PDFs and folders**
1. Open the file > **Share**.
2. Under **General access**, choose **Theta Xi (gttx.org)**, not "Anyone with the link".
   Then pick **Viewer** (or Commenter/Editor as needed).
   - Leaving it as **Restricted** and sharing with a Google Group such as
     `brothers@gttx.org` is even tighter, and it's easy to remove people later.
3. Click the gear icon and consider unchecking **Viewers and commenters can see
   the option to download, print, and copy** for sensitive files like past tests.
4. Better still, put files in a **Shared drive** owned by the chapter (not a
   member's personal drive) so they don't disappear when someone graduates. Set
   the shared drive's sharing settings so files can't be shared outside gttx.org.

**Google Forms (the intake form)**
- **Settings > Responses > Restrict to users in Theta Xi (gttx.org) and its
  trusted organizations**. Turn on "Collect email addresses: Verified" if you
  want to know who submitted.
- Keep the responses Sheet restricted the same way as above.

**Workspace-wide (admin)**
- Google Admin > Apps > Google Workspace > Drive and Docs > **Sharing settings**:
  set *Sharing outside of gttx.org* to **Off** (or "Allow only to allowlisted
  domains"). That stops anyone from accidentally making a chapter file public.
- Note: this may also block legitimate sharing with non-gttx.org people (alumni
  with personal emails, for example). Decide what fits the chapter.

**Quick check:** open each link in a private/incognito window. You should be
asked to sign in, and a non-gttx.org account should be refused.

---

## Project layout

```
resources.json      the buttons (edit this)
server.js           entry point
src/app.js          routes and the sign-in gate
src/auth.js         domain / account rules
src/google.js       Google OAuth wrapper
src/config.js       environment variable checks
src/resources.js    resources.json validation
src/views.js        HTML templates
public/             CSS and icon (public; never put private files here)
test/               automated tests (npm test)
render.yaml         Render deployment blueprint
.env.example        template for local secrets (.env is git-ignored)
```
