# raulduarte.org

Source of [raulduarte.org](https://raulduarte.org). The site is one page, built by
[Hugo](https://gohugo.io) from the data files in `data/` and published by Netlify from the `main`
branch. It uses no theme and no JavaScript library: the page is the templates in `layouts/`, two
stylesheets and one script.

## Where things are edited

| To change | Edit |
|---|---|
| Name, role, bio, interests, education, profile links, address, the three "Recent" cards | `data/profile.yaml` |
| Papers: title, coauthors, venue, year, abstract, links | `data/research.yaml` |
| Policy writing | `data/policy.yaml` |
| Teaching | `data/teaching.yaml` |
| Opinion pieces and interviews | `data/media.yaml` |
| Fellowships and grants | `data/awards.yaml` |
| Topics, their colors, and the links drawn on the research map | `data/research_map.yaml` |
| CV | replace `static/uploads/cv.pdf`, keeping the file name |
| Paper PDFs | `static/uploads/`, keeping the file names, since other sites link to them |
| Portrait | `assets/media/portrait.jpg` |
| Colors and typefaces | `assets/css/looks.css` |
| Layout and spacing | `assets/css/site.css` |
| Order of the sections, navigation | `layouts/index.html`, `layouts/partials/site/header.html` |

Each data file opens with a comment that lists its fields. The section anchors (`#about`, `#papers`,
`#teaching`, `#policy`, `#opinion`, `#awards`, `#contact`) are linked from elsewhere and should keep
their names.

## After changing a paper

The research map and the timeline are drawn from files that a script writes ahead of time. After
changing a title, an abstract, a paper's topic or place, or moving a paper from one group to
another, run

    python tools/research-map/make_map.py

and commit the three files it writes (`assets/js/research-map.js`,
`assets/js/research-map-sections.js`, `data/research_map_sizes.yaml`) together with the data change.
Netlify runs only Hugo, so the maps are not rebuilt there. `tools/research-map/README.md` explains
how works are placed and linked.

## Preview and publish

The site builds with Hugo extended 0.97.3, the version set in `netlify.toml`. To preview:

    hugo server

and open <http://localhost:1313>. Nothing else needs installing; the map script needs Python with
PyYAML.

Netlify builds every push. A push to `main` publishes the site; a pull request gets its own preview
address, posted on the pull request.

## Email address

The address never appears whole in the HTML that is served. `data/profile.yaml` holds it in two
parts, the templates print the parts through `layouts/partials/site/email.html`, and
`assets/js/site.js` joins them into a normal link in the reader's browser. A reader without
JavaScript sees `name 'at' domain`.

## Credits

The layout is adapted, with his permission, from
[Jose Morales-Arilla's site](https://github.com/josemoralesarilla/personal_webpage) (commit
`77f2f3f`, 24 December 2026). The research map is
[research-map](https://github.com/xuyiqing/research-map) 1.1.0 by Yiqing Xu, under the MIT license in
`tools/research-map/LICENSE`, with Jose's changes and two of this site's own, listed in
`tools/research-map/README.md`.

The typefaces are served from `static/fonts/` under the SIL Open Font License; each family's license
is in that folder.
