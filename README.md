# Barr's Map Explorer

An interactive map of modern art from 1890 to now, built on Alfred Barr's 1936
diagram for MoMA's "Cubism and Abstract Art". Tap a movement to see where it came
from, where it led, key artists and works; take the guided tour or the quiz.

Run locally: `python3 -m http.server` in this folder, then open http://localhost:8000
(opening `index.html` straight from disk won't load the data).

Data lives in `data/`: `nodes.json` holds the guided-tour order (`tour`) and every
box, arc and end point (`nodes`); `edges.json` lists the arrows (`from` → `to`,
`dashed` for Barr's dotted lines). Post-1935 nodes (`post: 1`) are placed by `yr`.

Original diagram data adapted from nadinesk's D3 gist
(https://gist.github.com/nadinesk/0dc8788afeefc0a0b245), after Ward Shelley's sketch.
Links after 1935 are an editorial extension, not Barr's.
