# raulduarte.org: working rules

Raul's personal site: one page built by Hugo from YAML in `data/`, published by Netlify from `main`.
`README.md` has the table of where each thing is edited. Read it first.

## Rules that are easy to break

- **Nothing goes live without Raul's go-ahead.** Netlify publishes every push to `main`. Work on a
  branch, show a local build or the pull request's preview, and merge only when he says so. The CV
  is the exception he has asked for before: "update my CV on the website" means replace the file,
  commit and push to `main`.
- **The email address never appears whole in served HTML.** No `mailto:` and no `user@domain` in
  anything Hugo writes. Print it only through `layouts/partials/site/email.html`. After any change
  near it, build and search the output for `mailto:` and `@yale.edu`; both must be absent from the
  `.html` files.
- **Rebuild the maps after touching a paper.** A change to a title, an abstract, a `map:` tag or a
  paper's group needs `python tools/research-map/make_map.py`, and the three files it writes are
  committed with the change. Netlify does not run Python.
- **Keep URLs and anchors.** `/uploads/cv.pdf` and the paper PDFs in `static/uploads/` are linked
  from other sites and from the CV; replace the files, never rename them. The section anchors
  `#about #papers #teaching #policy #opinion #awards #contact` keep their names.
- **What stays off the site.** A paper's "Submitted" status and grant amounts go on the CV only.
- **Text is Raul's.** When moving or reformatting content, carry his wording over unchanged; propose
  rewording separately.
- **The job market paper** is "Patronage Hierarchies, Corruption, and Tax Collection", published as
  `static/uploads/Patronage_Hierarchies_Tax.pdf`. When its abstract changes, update the abstract in
  `data/research.yaml` to match and rebuild the maps.

## Building here

- Hugo extended 0.97.3, the version in `netlify.toml`. On Raul's laptop it is not on PATH:
  `C:\Users\redua\tools\hugo\0.97.3\hugo.exe`.
- Check a change the way Netlify builds it, into a folder outside the repo:
  `hugo --gc --minify -b https://raulduarte.org -d <some temp folder>`. It should finish with no
  warnings.
- Use `python`, not `python3`. Write files from Python with `write_bytes`, since this repo's files
  use LF line endings.
- A safety hook blocks `git checkout -- <path>`, `rm -rf` and `git add -A`. Stage paths by name, and
  to read a committed version of a file use `git show HEAD:<path>`.

## Where the code comes from

The templates, `assets/css/site.css` and `assets/js/site.js` were adapted from Jose Morales-Arilla's
site (`josemoralesarilla/personal_webpage`, commit `77f2f3f`), with his permission; the footer
credits him and Yiqing Xu, whose `research-map` 1.1.0 (MIT) is in `tools/research-map/`. To pick up
a later improvement of Jose's, compare against that commit rather than copying files over: the
templates here differ in the email handling, the navigation, the Policy and Opinion sections, and
the colors and typefaces, which live in `assets/css/looks.css`.
