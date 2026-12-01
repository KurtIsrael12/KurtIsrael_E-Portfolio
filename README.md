# Kurt Israel Madiano — Portfolio

A one-page portfolio for a web developer with a security focus: hero with a wall of clickable project logos, a ticker of this page's own security policy, an at-a-glance strip, a four-step "How I work" scroll story, project cards, security, competitions, experience, about, skills and contact.

## Stack

Plain HTML, CSS and a little vanilla JS. No framework, no build step, no dependencies.

- **Nothing loads from another host until a visitor presses play on the Soundtrack.** Archivo (headings), Inter (body) and JetBrains Mono (code and dates) are self-hosted in `assets/fonts/` under the SIL Open Font License; the licence texts sit alongside. Archivo is subset to the weights, widths and glyphs the headings use.
- **Content-Security-Policy** in a `<meta>` tag on every page: `default-src 'none'`, with scripts, styles, images and fonts allowed from this site only, and `frame-src https://open.spotify.com` for the Soundtrack player. No inline scripts or styles.
- **CodeQL** scans the repository on every push to `main`.

## The logo wall and project cards

Each tile in the hero is a link to that project's live site, and so is the poster at the top of each card in the Work section.

- Images live in `assets/logos/`, one square file per project. CSS rounds the corners, so the file itself is a full square with its own background colour.
- To add a project: add an image, copy one `<li>` in the `.tiles` list and one `<li class="project project--name">` in the Work section of `index.html`, then give `.project--name` three colours in `style.css`: `--brand` (tints the card, its icons and chips), `--poster-bg` and `--poster-ink`.
- `project--wide` makes a card span both columns on wide screens; `project--flip` puts its poster on the right.
- `parker` is a stand-in mark drawn for this page. `can2go`, `scheduler`, `renental`, `trailsync`, `treetrack` and `plantara` come from each project's own brand folder, set on a square of its background colour.
- `puwesto`, `find`, `carsucomits`, `abay-app`, `abay-web` and `kidney` come from the projects' own brand files. `senyasi`, `robec` and `atongani` are stand-in marks drawn for this page: replace them with the real logos by saving over the files.

## How I work (chapters.js)

Four steps (Build, Harden, Break, Keep it private) scroll past a sticky stage where about 1,500 particles (750 on phones) re-form into a new shape for each step: code brackets, a shield, a flag, a padlock. Shapes are drawn on an offscreen canvas and sampled, so adding one is a new drawing function in `shapes` plus `data-shape` on a chapter. Plain 2D canvas with fake depth and perspective, no libraries. The loop runs only while the stage is on screen and the tab is visible; device pixel ratio is capped at 2. Without JavaScript the steps read as a plain list.

## Contrast

The page is dark except two light bands: Security, on a faint engineering-pad grid with dark ink (the light-blue accent is swapped for royal blue there to keep AA contrast), and the light-blue Contact band. The findings ledger sits on the Security band as a dark terminal window.

## Hero portrait

`assets/kurt-portrait.webp` is a cut-out (background removed, bottom faded into the page) shown large on the right, with the name set over it and a thin HUD ring behind. On phones it sits below the intro.

## Builder cursors (cursors.js)

Sixteen small coloured cursors appear to build the page as you scroll. Blocks (the sites tray, stats, section titles, project cards, the terminal, timeline entries, photos and so on) start as grey wireframe placeholders; a free cursor flies to a block's top-left corner and drags a selection box to the bottom-right, revealing the content behind it with the block's name and size, then fades out. Cursors are only visible while they are building something. They ignore the mouse. Everything is drawn on one fixed canvas with pointer-events off; the page itself is never hidden or changed, a placeholder that waits over 1.2 seconds fades on its own; each build takes about half a second, and the whole thing is off with reduced motion. To add or remove blocks, edit `TARGETS` in `cursors.js`.

## Live previews

Hovering (or focusing) a project poster scans a small browser window up into view showing the site's real front page, with a glowing line riding the edge of the reveal. On touch screens the window reveals as the card crosses the middle of the screen, where scroll-driven animations are supported.

- Screenshots live in `assets/previews/`, one 532×333 WebP per project, named like its logo. To refresh one, screenshot the live site at that ratio and save over the file.
- The OCCS Scheduler preview shows the site as it was before the Figma restyle (commit `d8f1c17` of KurtIsrael12/scheduler), built and screenshotted locally; its card still links to the live site.
- Each preview sits inside its poster's link, `aria-hidden`, so screen readers still hear just the project name.

## Soundtrack (fun.js)

One button loads Spotify's player for a single playlist, "wave to earth: all songs" (`0edXyF9cMM22m2BXTWh90q`). The iframe is created only on click, so the page makes no third-party request before that, and the script refuses any playlist but that one. To change it, update the ID in both `index.html` (`data-spotify`) and `fun.js` (`ALLOWED`). Visitors without a Spotify sign-in in their browser hear 30-second previews.

## Capture the flag and the coupon (fun.js)

The footer hides a flag and a box to submit it. The answer is checked against a SHA-256 hash. A correct flag sets off confetti, plays one of three original 8-bit celebration fanfares ("Level Clear", "Root Shell", "Flag Captured", synthesised live with the Web Audio API, no audio files), and shows a coupon for 5% off one commission.

- Codes look like `KIM5-XXXX-XXXX-C`, from the alphabet `23456789ABCDEFGHJKLMNPQRSTUVWXYZ`. The last character is a check: add up each of the eight X characters' position in that alphabet (0–31) times its place (1–8), take the total mod 32, and it should be the alphabet letter at that number. A code that fails is mistyped or made up.
- There is no server, so codes are not recorded anywhere and anyone who finds the flag can get one. Each browser keeps its code. Honour them by email at your discretion, for example one per client.
- Changing the flag: edit the footer text and replace `FLAG_SHA256` in `fun.js` with the new flag's SHA-256 (`printf '%s' 'flag{...}' | sha256sum`).

## Other assets

- `assets/photos/`: competition photos as WebP, resized and with metadata stripped. The QR code on the event badge is blurred on purpose: the original scanned to an attendee code.
- `assets/icons/`: small line icons used as CSS masks, so they take the colour of the card they sit on.
- `assets/noise.png`: the fine grain laid over the page.

## Motion

- **On load:** the name rises out of its line, the coloured sheets fan out from behind the tray and the tiles land in order.
- **On scroll** (browsers with scroll-driven animations): cards settle into place, the large logo behind each poster drifts, the medal swings in, the sheets fan wider and the footer name slides. These move things but never hide them, so nothing is missing where they are unsupported.
- **On a pointer:** the tray of sites tilts toward the pointer and floats above its sheets, icons near the pointer lift like a dock, the corner brackets on each poster close in like a target lock, arrows nudge, buttons press. The nav underline slides to the section in view, and the "Fixed" marks in the security ledger arrive once.

The particle stage is the only thing that keeps moving, with a slow sway so its depth reads on touch screens. `prefers-reduced-motion` switches its shapes in place without a tween and replaces everything else with a single fade, and the page reads the same with JavaScript off.

## Run locally

Open `index.html` in a browser, or serve the folder (e.g. `npx serve .` or `python -m http.server`) so relative asset paths resolve the same way they do on the deployed site.

## Deploy

Live at <https://kurtisraelmadiano.vercel.app/>. Vercel deploys the `main` branch as a static site: no build step, the repository root is served as is, and `404.html` is its not-found page (so that page links to its CSS and favicon from the root).
