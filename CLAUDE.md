# Barr's Map Explorer

An interactive, educational map of modern and contemporary art, built on Alfred Barr's
1936 "Cubism and Abstract Art" diagram and extended from 1935 to the present.
Hosted on GitHub Pages as a static site.

## Current state
- `index.html` is a working single-file prototype: SVG diagram, detail panel,
  guided tour, quiz. All data (nodes `N`, edges `E`, tour order `TOUR`) is inline JS.
- Nodes above 1935 use Barr's positions; post-1935 nodes (`post:1`) are placed by year.

## Goals for this repo
1. Move the data out of `index.html` into `data/nodes.json` and `data/edges.json`
   so it is easy to read, edit and review.
2. Add artwork images (see rules below).
3. Keep it a plain static site: no build step, no framework, no backend.
   It must run by opening `index.html` through any static server and on GitHub Pages
   from the `main` branch root.

## Rules
- Art-history accuracy matters more than features. Do not invent artworks, dates or
  attributions. If unsure about a fact, flag it in `NOTES.md` instead of guessing.
- Barr's own links stop at 1935. Everything after is our editorial reading;
  keep the "Barr's chart ends here" line and the "after Barr" labels.
- Barr's original box label was "Negro Sculpture"; show "African sculpture" with the
  note explaining the change.
- Images: only public-domain images from open-access museum APIs:
  - Art Institute of Chicago API (`https://api.artic.edu/api/v1/artworks/search`,
    check `is_public_domain`, image URL
    `https://www.artic.edu/iiif/2/{image_id}/full/843,/0/default.jpg`)
  - The Met Collection API (`https://collectionapi.metmuseum.org/public/collection/v1/`,
    check `isPublicDomain`)
  Most works after about 1930 are still in copyright: for those, show no image, just a
  link to the holding museum's page. Never hotlink images from Wikipedia, Google or
  artist sites.
- Do the image lookup once with a script (`scripts/fetch-images.mjs`, Node 18+, no
  dependencies) that writes `data/artworks.json`; the page reads that file. Don't
  call museum APIs from the page at runtime.
- Keep the look: white ground, black lines, red (#d7140a) accents, Archivo + Inter,
  works on a phone (diagram scrolls sideways), light and dark mode.
- Accessibility: every node is keyboard-focusable; images get alt text
  ("Title, Artist, Year").

## Deploy
- Public GitHub repo, Pages set to "Deploy from a branch", `main`, `/ (root)`.
- Site URL: `https://<username>.github.io/barr-map/`
- Use relative paths only (`data/nodes.json`, not `/data/nodes.json`), or the site
  breaks under the `/barr-map/` subpath.
