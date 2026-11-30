# Prompts to paste into Claude Code, one at a time

## 1. Set up and publish what's here
Read CLAUDE.md and index.html. Initialise git, create a public GitHub repo called
barr-map with the gh CLI, push, and turn on GitHub Pages from main / root.
Give me the live URL when it's up.

## 2. Split out the data
Move the nodes, edges and tour order out of index.html into data/nodes.json and
data/edges.json, and load them with fetch(). Nothing should look or behave
differently. Start a local server and check every node still opens. Commit and push.

## 3. Fact-check
Go through data/nodes.json and check every date, artist and artwork. List anything
you're unsure of in NOTES.md with your reason, and fix only what you're confident is
wrong. Show me the list before committing.

## 4. Add images
Write scripts/fetch-images.mjs as described in CLAUDE.md, run it, and show me which
works got a public-domain image and which didn't. Then show images in the detail
panel (lazy-loaded, with a credit line and a link to the museum page). Commit and push.

## Ideas for later
- Hover previews on desktop; a search box; a "compare two movements" view.
- Shareable links per node (#cubism).
- More missing branches: Mexican muralism, the Harlem Renaissance, Indigenous
  modernisms, Négritude, the Bengal School.
