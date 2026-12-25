# Research maps

Builds the site's interactive maps: one for the papers of the Research section and one for the
reports of the Policy section (both on the home page), and one with everything at `/research-map/`.

    pip install pyyaml
    python3 tools/research-map/make_map.py

This reads `data/research.yaml`, `data/policy.yaml` and `data/research_map.yaml` and writes

- `assets/js/research-map.js`, the map of the `/research-map/` page;
- `assets/js/research-map-sections.js`, the two maps of the home page in one file;
- `data/research_map_sizes.yaml`, the size of each drawing, which the pages use to keep room for a
  map before it is drawn.

Commit the three together with the data change: the site's host only runs Hugo, so the maps are not
rebuilt there.

To try a change without touching the site, write the full map and a plain page somewhere else:

    python3 tools/research-map/make_map.py --out /tmp/map
    python3 tools/research-map/make_map.py --out /tmp/map --layout network

## What goes on the maps

Every entry in `data/research.yaml` and every report in `data/policy.yaml` with a `map:` tag:
`map: {key: my-paper, theme: trade, where: [Mexico]}`. `key` is a short id (it is also the entry's
address on the home page, `#w-my-paper`), `theme` is an id from `data/research_map.yaml`, and
`where` lists the places the work is about.

A work's stage comes from where it is listed: Publications and chapters are published (or accepted,
when the entry says `status: "Accepted"`), then revise and resubmit, working papers, and work in
progress. A report with `status: "Draft"` is drawn as in progress.

Themes, their colors, the Where buttons of the full map and hand-made corrections to the links are
all in `data/research_map.yaml`. The same themes are the topic buttons above the two lists.

## How the home page works with its maps

The two home-page maps are built with `embed: true`: they carry no abstracts, their key is a plain
legend, and they tell the page what the reader selects. `assets/js/site.js` listens: a mark goes to
the entry with that key in the list (`rmap:select`), a bubble sets the topic filter (`rmap:theme`),
and the topic buttons set the map's theme in return (`box.rmapTheme`).

With a mouse the title shows on hover and a click goes to the entry. A finger has no hover, so on a
touch screen the first tap opens a short card (topic, title, coauthors, venue) and the second tap,
or the card's button, goes to the entry. The button's words are set in `GO` in `make_map.py`.
The comment at the top of `src/map.js` lists the events and handles.

## Where the code comes from

`build.py` and `src/` are adapted from [research-map](https://github.com/xuyiqing/research-map)
1.1.0 by Yiqing Xu, under the MIT license in `LICENSE`. The local changes are marked `local:` in
the code:

- a mark's shape says what a work is (circle: research; square: policy report) and its fill says
  where it stands (solid: published or accepted; ring with a dot: revise and resubmit; hollow:
  working paper; dashed: in progress or draft);
- the key under the full map is a row of buttons that show one kind of mark at a time, and works
  with the Where buttons;
- the timeline ends in columns for what is not yet published (Accepted, Working papers, In progress);
- the card shows coauthors, the stage or venue, an award, and the entry's links;
- one file can carry several maps, each drawn in the box that names it, and a map can be embedded
  in a page that lists the works itself (events and handles for that page);
- the site's colors and typefaces.
