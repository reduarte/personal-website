# Research maps

Builds the site's interactive maps: the map of the papers in the Research section of the home
page, and the map at `/research-map/`, which shows papers and policy writing together.

    pip install pyyaml
    python tools/research-map/make_map.py

On this machine the interpreter is `python` (`python3` is a Windows stub that does not run).

This reads `data/research.yaml`, `data/policy.yaml` and `data/research_map.yaml` and writes

- `assets/js/research-map.js`, the map of the `/research-map/` page;
- `assets/js/research-map-sections.js`, the map of the home page;
- `data/research_map_sizes.yaml`, the size of each drawing, which the pages use to keep room for a
  map before it is drawn.

Commit the three together with the data change: the site's host only runs Hugo, so the maps are not
rebuilt there.

To try a change without touching the site, write the full map and a plain page somewhere else:

    python tools/research-map/make_map.py --out some/folder
    python tools/research-map/make_map.py --out some/folder --layout network

## What goes on the maps

Every entry in `data/research.yaml` and every piece in `data/policy.yaml` with a `map:` tag:
`map: {key: my-paper, theme: customs, where: [Paraguay]}`. `key` is a short id (it is also the
entry's address on the home page, `#w-my-paper`), `theme` is an id from `data/research_map.yaml`,
and `where` lists the places the work is about.

A paper's stage comes from the group it is listed in, by the group's `id`: `publications` are
published (or accepted, when the entry says `status: "Accepted"`), `working-papers` are working
papers, and `work-in-progress` is drawn as in progress. A policy piece with `status: "Draft"` is
drawn as in progress.

Themes, their colors, the Where buttons of the full map and hand-made links are all in
`data/research_map.yaml`. The same themes are the topic buttons above the paper list.

Links between works come from the words their titles and abstracts share. A paper without an
abstract has only its title to go on, so most links are set by hand under `links: add:`. When a
paper gets an abstract, check whether its hand-made links are still needed.

## How the home page works with its map

The home-page map is built with `embed: true`: it carries no abstracts, its key is a plain legend,
and it tells the page what the reader selects. `assets/js/site.js` listens: a mark goes to the entry
with that key in the list (`rmap:select`), a bubble sets the topic filter (`rmap:theme`), and the
topic buttons set the map's theme in return (`box.rmapTheme`).

With a mouse the title shows on hover and a click goes to the entry. A finger has no hover, so on a
touch screen the first tap opens a short card (topic, title, coauthors, venue) and the second tap,
or the card's button, goes to the entry. The button's words are set in `GO` in `make_map.py`.
The comment at the top of `src/map.js` lists the events and handles.

The Policy section is a short list without a map of its own. `SECTIONS` in `make_map.py` says how
to give it one.

## Where the code comes from

`build.py` and `src/` are [research-map](https://github.com/xuyiqing/research-map) 1.1.0 by Yiqing
Xu, under the MIT license in `LICENSE`, as adapted by Jose Morales-Arilla for
[his site](https://github.com/josemoralesarilla/personal_webpage). His changes are marked `local:`
in the code:

- a mark's shape says what a work is (circle: research; square: policy writing) and its fill says
  where it stands (solid: published or accepted; ring with a dot: revise and resubmit; hollow:
  working paper; dashed: in progress or draft);
- the key under the full map is a row of buttons that show one kind of mark at a time, and works
  with the Where buttons;
- the timeline ends in columns for what is not yet published (Accepted, Working papers, In progress);
- the card shows coauthors, the stage or venue, an award, and the entry's links;
- one file can carry several maps, each drawn in the box that names it, and a map can be embedded
  in a page that lists the works itself (events and handles for that page).

Two changes were made for this site: `make_map.py` builds one home-page map instead of two, and
`src/map.css` takes its ink, accent, rules and typefaces from the page's own CSS variables
(`assets/css/looks.css`), so the map follows the site's look without being rebuilt.
