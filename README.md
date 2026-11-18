# Kurt Israel Madiano — Portfolio

A one-page portfolio for a web developer with a security focus: hero with a wall of clickable project logos, project cards, security, competitions, experience, about, skills and contact.

## Stack

Plain HTML, CSS and a little vanilla JS. No framework, no build step, no dependencies.

- **Nothing loads from another host.** Archivo (headings), Inter (body) and JetBrains Mono (code and dates) are self-hosted in `assets/fonts/` under the SIL Open Font License; the licence texts sit alongside. Archivo is subset to the weights, widths and glyphs the headings use.
- **Content-Security-Policy** in a `<meta>` tag on every page: `default-src 'none'`, with scripts, styles, images and fonts allowed from this site only. No inline scripts or styles.
- **CodeQL** scans the repository on every push to `main`.

## The logo wall and project cards

Each tile in the hero is a link to that project's live site, and so is the poster at the top of each card in the Work section.

- Images live in `assets/logos/`, one square file per project. CSS rounds the corners, so the file itself is a full square with its own background colour.
- To add a project: add an image, copy one `<li>` in the `.tiles` list and one `<li class="project project--name">` in the Work section of `index.html`, then give `.project--name` three colours in `style.css`: `--brand` (tints the card, its icons and chips), `--poster-bg` and `--poster-ink`.
- `project--wide` makes a card span both columns on wide screens; `project--flip` puts its poster on the right.
- `puwesto`, `find`, `carsucomits`, `abay-app`, `abay-web` and `kidney` come from the projects' own brand files. `senyasi`, `robec` and `atongani` are stand-in marks drawn for this page: replace them with the real logos by saving over the files.

## Other assets

- `assets/photos/`: competition photos as WebP, resized and with metadata stripped. The QR code on the event badge is blurred on purpose: the original scanned to an attendee code.
- `assets/icons/`: small line icons used as CSS masks, so they take the colour of the card they sit on.
- `assets/noise.png`: the fine grain laid over the page.

## Motion

- **On load:** the name rises out of its line, the coloured sheets fan out from behind the tray and the tiles land in order.
- **On scroll** (browsers with scroll-driven animations): cards settle into place, the large logo behind each poster drifts, the medal swings in, the sheets fan wider and the footer name slides. These move things but never hide them, so nothing is missing where they are unsupported.
- **On a pointer:** icons near the pointer lift like a dock, arrows nudge, buttons press. The nav underline slides to the section in view, and the "Fixed" marks in the security ledger arrive once.

Nothing loops. `prefers-reduced-motion` replaces all of it with a single fade, and the page reads the same with JavaScript off.

## Run locally

Open `index.html` in a browser, or serve the folder (e.g. `npx serve .` or `python -m http.server`) so relative asset paths resolve the same way they do on the deployed site.

## Deploy

Live at <https://kurt-israel-e-portfolio.vercel.app/>. Vercel deploys the `main` branch as a static site: no build step, the repository root is served as is, and `404.html` is its not-found page (so that page links to its CSS and favicon from the root).
