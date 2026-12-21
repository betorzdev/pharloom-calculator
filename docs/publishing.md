# Publishing: the closed source and the public deploy repo

For the maintainer. The source (this repo) is meant to be **private**; what the web serves is the
**minified output** of `tools/publish.js`, pushed to a separate **public deploy repo** that GitHub
Pages serves on the same domain (`pharloomcalculator.com`). This file has what the script does and
the steps that are yours to do by hand, in order. **Nothing in the code that prepares this creates
a repo, changes a visibility, pushes, or touches DNS or Pages settings.**

## What stays the same

The source is exactly as it was: no framework, no build, classic scripts, data in `.js` files,
`index.html` opens with a double click over `file://`, `npm test` has no dependencies. Only what
leaves the repo is minified, and only by `tools/publish.js` (its single dependency is esbuild, a
`devDependency`: `npm install` once; tests and the page never need it). Why esbuild: one
dependency with no sub-dependencies that minifies both the JS and the CSS, shortens local names but
keeps the names the classic scripts share through the global scope, and runs in under a second.

The code already published (every commit until the repo goes private) **stays MIT forever**:
clones and forks taken before keep that licence. Closing the repo closes what comes next. Albert's
choice: **all rights reserved for everything new**. The source's `LICENSE` already says so, split at
a git tag, `mit-final` (the last commit that was public): MIT, its text kept, up to the tag; all
rights reserved after it. **That text is true only from the move**: this PR must not be merged
before step 2 below. The build writes its own short `LICENSE` notice into the served folder (the
served code is proprietary, what was published before stays MIT, the game's assets, the wiki's data
and the fonts keep their own terms); the source's `LICENSE` is never copied.

## Building and checking

```sh
npm install                                        # once: esbuild
npm run publish-site -- --out ~/site-build         # builds a folder, pushes nothing
npm run drive -- --save <user#.dat> --site ~/site-build --view home,map,progress --width 1440,390 --port 9451
npm run drive -- --save <user#.dat> --site ~/site-build --http --view home,map --width 1440,390 --port 9451
```

`--out` must be a new (or empty) folder outside the repo (`--force` empties it first). The build:

- copies what the live site serves: `index.html`, `404.html`, the subpage folders (every top-level
  folder with an `index.html`: `map/`, `es/`, `reelbugs/`...), `css/`, `js/`, `assets/`, `CNAME`,
  `.nojekyll`, `robots.txt`, `sitemap.xml`, `favicon.ico` and Google's `google*.html`;
- leaves out everything else (`design/`, `kb/`, `tools/`, `test/`, `docs/`, `.claude/`, `.githooks/`,
  `CLAUDE.md`, `README.md`, `LICENSE`, the package files). Only tracked files go in: an untracked
  file never leaves the machine. A new top-level entry it doesn't know is **not** published and the
  script names it in a warning: add it to `PUBLIC_*` (or `PRIVATE`) in `tools/publish.js`;
- minifies the JS, the CSS and the pages (comments, indentation, inline scripts and styles), keeps
  the vendored QR library's licence notice, and checks that every local `src` and `href` of every
  page exists in the output;
- adds `?v=<hash of the file>` to every script and stylesheet URL, and to the one script
  `app-handoff.js` loads later. After a deploy a browser can't mix an old script with a new one
  (the case `mend()` in `js/app.js` cures after the fact): the same content keeps the same URL, so
  the cache still works for what didn't change.

Over `--site`, `tools/drive.js` seeds the save with the source's own code and opens the built
`index.html`; `--http` serves the folder from a throwaway local server instead of `file://`. Both
must show zero console errors. In a minified build an error's line is always 1 (the counter's
`at: file.js:1`): to debug, reproduce it in the source.

## The day-to-day, once it is set up

1. Work and merge as always (branch, PR to `dev`, release to `main`).
2. On `main`, up to date: `npm run publish-site -- --push <deploy repo URL>` (the first time with a
   check in a folder, as above).
3. The script clones the deploy repo's branch (`--branch`, default `main`), replaces its whole
   content with the build, commits `deploy <source commit>` and pushes (never forced). If nothing
   changed it says so. It refuses a remote that is one of this repo's own, and without `--push`
   nothing leaves the machine. Pages rebuilds in a minute or two.

## Your checklist (after Team Cherry answers)

Do these yourself, in this order. None of it is done by any script here.

1. **Dry run.** Build to a folder, drive it over `file://` and `--http` with a real save, open it
   by hand in a browser (`npm run serve` style, or double click), look at the Map, Progress and a
   subpage (`map/`, `es/`).
2. **Create the boundary tag, then merge the licence.** Before the licence change lands anywhere,
   tag the last commit that is public (the head of the public `main`; if a public branch such as
   `dev` carries newer code you also want to stay MIT, that commit instead): `git tag -a mit-final
   <commit> -m "Last commit published under the MIT License"` and `git push origin mit-final`. Only
   then merge the PR that carries the new `LICENSE` (it has to come after the tag in history, or the
   text lies about the boundary). Check `git log mit-final..HEAD` is everything the licence calls
   proprietary. The tag stays in the private repo: the old public commits are MIT with or without
   it.
3. **Verify the domain on your GitHub account** (Settings, Pages, Verified domains: a TXT record
   on `pharloomcalculator.com`). It lets the domain move between repos without anyone else being
   able to claim it, and it makes the move below shorter.
4. **Create the public deploy repo** (for example `betorzdev/pharloom-site`), empty, no README,
   with **Issues enabled** (see 9). Same account as the source: then DNS stays as it is. If it
   goes in an organisation, the domain's DNS records have to point at that account's Pages.
5. **Push the first build** to it: `npm run publish-site -- --push <its URL>`. Pages isn't on
   there yet, so nothing changes on the live site.
6. **Move Pages.** In the *source* repo: Settings, Pages, remove the custom domain and turn Pages
   off. In the *deploy* repo: Settings, Pages, deploy from branch `main`, `/ (root)`; the `CNAME`
   in the build sets `pharloomcalculator.com`. Wait for the certificate and tick **Enforce
   HTTPS** (minutes to an hour). Between the two steps the site can be down: do it at a quiet
   hour (Footworn's visit counts show which).
7. **Check the domain**: `https://pharloomcalculator.com/`, `/es/`, `/map/`, a wrong address
   (404 page), `/sitemap.xml`, `/robots.txt`, `/google3dc5541c472018ec.html`; `view-source:` shows
   `?v=` on every script; the page loads with no console errors; Footworn still counts the visit;
   Search Console still shows the property verified and the sitemap read.
8. **Then make the source repo private** (Settings, General, Danger Zone, Change visibility).
   Do it after 7, never before: a private repo with Pages on a free plan unpublishes the site.
   Forks of the public repo that already exist stay public copies, under the MIT they were taken
   under. Local clones, the `.githooks` setting (`git config core.hooksPath .githooks`) and the
   token of `gh` keep working.
9. **Links to the old repo.** **The footer's GitHub links must change at the move** (it isn't done
   in this PR, because another one was editing `js/app.js`). The footer of the page (`js/app.js`:
   `REPO`, the GitHub button, the issues link, the star link and the "study" link to
   `design/00-study.md`), the README and `docs/guide.md`'s "Credits and licences" (which still says
   MIT) point
   at `github.com/betorzdev/pharloom-calculator`, which a private repo makes a 404 for everyone
   else. Point them at the deploy repo (its Issues and its star) or drop the ones that no longer
   make sense; that is a change in the source, published like any other.
10. **Tell the sibling** (hallownest-calculator) only if it will follow the same road: this one is
    separate, nothing here touches it.

## What this does not do

It doesn't hide the code from a visitor: the JS the page serves is minified, not secret, and what
runs in the browser can always be read. What it closes is the source (the repo, the generators,
`design/`, `kb/`, the tests and the history). Anything that must be private for real (the premium's
checks) has to run on a server, not in these files.
