#!/usr/bin/env python3
"""Build the site's research maps from its data files.

    pip install pyyaml
    python tools/research-map/make_map.py

Reads data/research.yaml and data/policy.yaml (every entry with a `map:` tag) and
data/research_map.yaml (themes, hand-made links), and writes three files:

    assets/js/research-map.js            research and policy writing on one map, for /research-map/
    assets/js/research-map-sections.js   the smaller map of the home page: the papers of the Research
                                         section
    data/research_map_sizes.yaml         the size of each drawing, so the pages can keep room for it

Commit the three with the data change: the site's host only runs Hugo, so the maps are not rebuilt there.

    python tools/research-map/make_map.py --layout network     # try another look
    python tools/research-map/make_map.py --out some/folder    # the full map and a plain page, somewhere else

The drawing itself is build.py and src/, adapted by Jose Morales-Arilla (josemoralesarilla.com) from
https://github.com/xuyiqing/research-map. This site's changes to his version: one home-page map
instead of two (SECTIONS), and the map takes its ink, accent and typefaces from the page (src/map.css).
"""
import argparse
import contextlib
import io
import re
import sys
import tempfile
from pathlib import Path

try:
    import yaml
except ImportError:
    sys.exit("make_map.py needs PyYAML: pip install pyyaml")

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True  # no __pycache__ folder in the repository
import build as rmap  # noqa: E402

# the stage of a research entry comes from the group it is listed in, unless its status says otherwise
GROUP_STAGE = {"publications": "published", "chapters": "published", "revise-and-resubmit": "revise and resubmit",
               "working-papers": "working", "work-in-progress": "in progress"}
# the home page's maps: name, the kind of work each shows. This site has one, in the Research section;
# the Policy section is a short list without a map. To give it one, add ("policy", "policy") here and
# call the site/topics.html partial from layouts/partials/site/policy.html.
SECTIONS = [("research", "research")]
# The words on the button of a section map's card (the card opens when a mark is tapped on a touch screen).
GO = {"research": "Go to the paper in the list", "policy": "Go to the report in the list"}


def fail(msg):
    sys.exit("make_map: " + msg)


def read(name):
    path = ROOT / "data" / name
    try:
        return yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    except FileNotFoundError:
        fail(f"data/{name}: file not found")
    except yaml.YAMLError as e:
        fail(f"data/{name}: this is not valid YAML: {e}")


def entry(tag, where, **fields):
    """One work for the map; tag is the entry's `map:` value."""
    if not isinstance(tag, dict) or not tag.get("key") or not tag.get("theme"):
        fail(f"{where}: its map tag needs key and theme, like map: {{key: my-paper, theme: trade}}")
    out = dict(key=str(tag["key"]), theme=str(tag["theme"]), where=tag.get("where") or [], go=tag.get("go"), **fields)
    if tag.get("year"):
        out["year"] = tag["year"]
    return {k: v for k, v in out.items() if v not in (None, "", [])}


def shown(title):
    """A title as the page's lists show it: Hugo sets an apostrophe after a letter as a typographic one."""
    return re.sub(r"(?<=\w)'", "\u2019", str(title or ""))


def collect():
    works = []
    for g in read("research.yaml").get("groups") or []:
        for it in g.get("items") or []:
            if "map" not in it:
                continue
            status = str(it.get("status") or "").strip() or GROUP_STAGE.get(g.get("id"), "published")
            aw = it.get("award") or {}
            award = ", ".join(str(x) for x in (aw.get("name"), aw.get("by"), aw.get("year")) if x)
            works.append(entry(it["map"], f"data/research.yaml, '{it.get('title')}'", title=shown(it.get("title")), kind="research",
                               status=status, year=it.get("year"), venue=it.get("venue"), url=it.get("url"),
                               coauthors=it.get("coauthors"), abstract=it.get("abstract"), links=it.get("links"),
                               award=award))
    for it in read("policy.yaml").get("reports") or []:
        if "map" not in it:
            continue
        works.append(entry(it["map"], f"data/policy.yaml, '{it.get('title')}'", title=shown(it.get("title")), kind="policy",
                           status=it.get("status") or "published", year=it.get("year"), date=it.get("date"),
                           venue=it.get("publisher"), url=it.get("url"), coauthors=it.get("coauthors"), links=it.get("links")))
    keys = [w["key"] for w in works]
    twice = sorted({k for k in keys if keys.count(k) > 1})
    if twice:
        fail(f"these map keys are used by more than one entry: {', '.join(twice)}")
    return works, read("research_map.yaml")


def lay_out(works, conf, name, layout, section=None):
    """Lay one map out and return its data. section: the name of a home-page map, which shows part of the
    works inside a page that lists them itself."""
    themes = [t for t in conf.get("themes") or [] if any(w["theme"] == str(t["id"]) for w in works)]
    keys = {w["key"] for w in works}
    links = conf.get("links") or {}
    inside = lambda pairs: [p for p in pairs or [] if p[0] in keys and p[1] in keys]  # a pair needs both works on this map
    papers = dict(name=name, title=f"{name}: {str(conf.get('title') or 'Research map').lower()}",
                  intro=conf.get("intro") or "", papers=[{k: v for k, v in w.items() if k != "theme"} for w in works])
    tdoc = dict(layout=layout, timeline=conf.get("timeline") or "switch",
                themes=[dict(id=str(t["id"]), name=t["name"], color=t.get("color"),
                             papers=[w["key"] for w in works if w["theme"] == str(t["id"])]) for t in themes],
                add=inside(links.get("add")), cut=inside(links.get("cut")), ignore_words=conf.get("ignore_words") or [])
    if section:
        tdoc.update(map=section, embed=True, go=GO[section])
    elif conf.get("where"):
        tdoc["where"] = conf["where"]
    with tempfile.TemporaryDirectory() as tmp:
        pp, tp, od = Path(tmp) / "papers.yaml", Path(tmp) / "themes.yaml", Path(tmp) / "site"
        pp.write_text(yaml.safe_dump(papers, allow_unicode=True, sort_keys=False), encoding="utf-8")
        tp.write_text(yaml.safe_dump(tdoc, allow_unicode=True, sort_keys=False), encoding="utf-8")
        with contextlib.redirect_stdout(io.StringIO()):  # build.py names its own output files, which are thrown away here
            data = rmap.build(pp, tp, od)
        page = (od / "index.html").read_text(encoding="utf-8")
    return data, page


def size(data):
    """The size of a map's two drawings (wide screens, narrow screens), as CSS aspect ratios."""
    L = data["layouts"]
    return dict(wide=f"{L['wide']['W']} / {L['wide']['H']}", tall=f"{L['tall']['W']} / {L['tall']['H']}",
                works=len(data["papers"]), links=len(data["links"]))


def main():
    ap = argparse.ArgumentParser(description="Build the site's research maps from its data files.")
    ap.add_argument("--layout", choices=["bubbles", "network", "overlap"], help="override layout: in data/research_map.yaml")
    ap.add_argument("--out", help="write the full map (research-map.js) and a plain index.html to this folder, and nothing else")
    args = ap.parse_args()

    works, conf = collect()
    ids = [str(t.get("id")) for t in conf.get("themes") or []]
    unknown = sorted({w["theme"] for w in works} - set(ids))
    if unknown:
        fail(f"these theme ids are used in a map tag but are not in data/research_map.yaml: {', '.join(unknown)}")
    name = read("profile.yaml").get("name") or ""
    layout = args.layout or conf.get("layout") or "bubbles"

    full, page = lay_out(works, conf, name, layout)
    if args.out:
        out = Path(args.out)
        out.mkdir(parents=True, exist_ok=True)
        (out / "research-map.js").write_text(rmap.compose(full), encoding="utf-8")
        (out / "index.html").write_text(page, encoding="utf-8")
        print(f"wrote {out / 'research-map.js'} and {out / 'index.html'}")
    else:
        parts = [lay_out([w for w in works if w["kind"] == kind], conf, name, layout, section)[0] for section, kind in SECTIONS]
        js = ROOT / "assets" / "js"
        (js / "research-map.js").write_text(rmap.compose(full), encoding="utf-8")
        (js / "research-map-sections.js").write_text(rmap.compose(parts), encoding="utf-8")
        sizes = {"full": size(full), **{section: size(d) for (section, _), d in zip(SECTIONS, parts)}}
        (ROOT / "data" / "research_map_sizes.yaml").write_text(
            "# Written by tools/research-map/make_map.py. Do not edit: the pages use these sizes to keep room\n"
            "# for each map before it is drawn.\n" + yaml.safe_dump(sizes, sort_keys=False), encoding="utf-8")
        print("wrote assets/js/research-map.js, assets/js/research-map-sections.js and data/research_map_sizes.yaml")
        for k, v in sizes.items():
            print(f"  {k}: {v['works']} works, {v['links']} links")
    by = {}
    for w in works:
        s = rmap.stage_of(w)
        k = ("draft report" if s == "progress" else "policy report") if w["kind"] == "policy" else {
            "published": "published", "accepted": "published", "rr": "revise and resubmit",
            "working": "working paper", "progress": "in progress"}[s]
        by[k] = by.get(k, 0) + 1
    print(", ".join(f"{n} {k}" for k, n in by.items()))


if __name__ == "__main__":
    main()
