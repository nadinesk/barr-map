# Fact-check notes

Fact-check of `data/nodes.json`, 30 November 2026. All 50 nodes were checked: dates,
lifespans, artist attributions and the dates of all 140 listed works.

**Result: no clear errors found, so `data/nodes.json` is unchanged.** The items below
are worth a second look. None is changed in the data until someone confirms it.

## Unresolved: need a source check

1. **Fluxus naming date** (`performance`: "Fluxus (named by George Maciunas in 1962)").
   Maciunas picked the word in 1960–61 for a planned magazine. It appears on invitation
   cards in spring 1961, and its first public use as the group's name was the Wuppertal
   festival brochure of June 1962. Tate and Britannica give 1961. "1962" is defensible
   but contested. Possible rewording: "named by George Maciunas in the early 1960s".

2. **Redon's dashed line** (`redon` summary and edge `redon → expressionism`, dashed).
   A Leiden University study of the chart describes a dotted line from Redon to
   Expressionism. A MoMA archive document instead mentions a dotted arrow from Redon to
   "Abstract Surrealism". Check this against a good image of Barr's 1936 chart.

3. **All pre-1935 edges.** The links come from an earlier D3 gist that followed Ward
   Shelley's sketch, not directly from Barr's chart. They have not been checked one by
   one against the 1936 original, though CLAUDE.md says these should be Barr's own
   links. The Brancusi links do match: MoMA confirms a dotted red line to Machine
   Esthetic and a solid line to Non-Geometrical Abstract Art.

## Wording that may overstate

4. **Dataland "the first museum of AI art"** (`ai`). The opening date (20 June 2026, The
   Grand LA) and the opening show "Machine Dreams: Rainforest" are confirmed. "First
   museum of AI arts" is Dataland's own billing, so consider "billed as the first…".

5. **"MoMA's 1932 show named it the International Style"** (`modarch`). The show was
   titled *Modern Architecture: International Exhibition*. The label "The International
   Style" comes from Hitchcock and Johnson's book published alongside it. Loose, not
   wrong.

## Editorial placements (interpretation, not fact)

6. Some artists are placed in movements they are only loosely tied to. These are
   reasonable readings, not errors: Maria Lassnig (Neo-Expressionism), Yayoi Kusama
   (Neo-Dada and Happenings), Alma Thomas (Color Field), Ana Mendieta (Land art),
   Harold Cohen (AI, alongside his 1973 AARON listed under video and computer art).
   Kusama's *Phalli's Field* (1965) under Immersive installation is an ancestor of the
   2000s–2020s trend rather than part of it.

## Checked and fine, noted for reviewers

7. ***Street, Dresden*, Kirchner, 1908.** The canvas is dated 1907 and was reworked in
   1919. MoMA dates it 1908, which matches the data.
8. **2026 Venice Biennale** (`global`). *In Minor Keys* opened 9 May 2026 (to
   22 November), realised after Koyo Kouoh's death in May 2025. Confirmed.
9. **Kandinsky and the 1910 Munich Islamic art show** (`neareast`). His visit is
   documented by his review in *Apollon* (October 1910); Matisse also visited.

## Museum and Wikipedia links (checked 30 November 2026)

10. **Hamilton, *Just what is it that makes today's homes so different, so
    appealing?*** One record gives Kunsthalle Tübingen as the holder, another a
    private collection, and the Kunsthalle's site doesn't list it. No link until a
    holder is confirmed.
11. **Links not checked by loading the page.** MoMA, the National Gallery of Art, the
    Stedelijk and the Brooklyn Museum block scripted requests. Those 12 links were
    confirmed from each museum's own search-indexed page title, not by opening them.
    Spot-check a few in a browser.
12. **Tracey Emin, *My Bed*.** Privately owned and lent to Tate in 2014 "for at least
    ten years". Whether the loan was renewed after 2024 is unconfirmed, so no Tate
    link.
13. **Atsuko Tanaka, *Electric Dress*.** The 1956 original is lost. The Takamatsu City
    Museum of Art holds a 1986 reconstruction, and the Centre Pompidou says the dress
    is in its collection without saying which version. The note mentions only
    Takamatsu.
14. **Series and multiples have no link on purpose:** Physichromies, Penetrables,
    Bichos, Parangolés, Date Paintings, Wall Drawings, the Guerrilla Girls poster,
    CryptoPunks. Linking one museum's example could be read as "the" work.

15. **Rozanova, *Green Stripe*.** Holder given as the Rostov Kremlin Museum-Reserve on
    the strength of secondary sources (art press, Wikipedia); no museum record found.
16. **Brandt, *Tea infuser MT49*.** MoMA holds a 1924 Brandt teapot, but I couldn't
    confirm it is MT49, so no link and no note. The title shows as plain text.
17. **Wikipedia links (`data/wikipedia.json`).** Each is the exact article about the
    work, found by `scripts/fetch-wikipedia.mjs` and checked by hand. Rejected
    automatic matches are listed in that script's `REJECT`, with reasons: a
    different Gonzalez-Torres work, the Bauhaus school instead of the building, and
    the phrase "electronic superhighway" instead of Paik's work. Redirects to an
    artist's biography (*Sun Tunnels*, *The Weather Project*) are blocked by rule.
    Works with no article about them get no Wikipedia link at all.

## Sources

- [Fluxus (Wikipedia)](https://en.wikipedia.org/wiki/Fluxus), [Fluxus 1](https://en.wikipedia.org/wiki/Fluxus_1), [Tate: Fluxus](https://www.tate.org.uk/art/art-terms/fluxus)
- [MoMA archives, *Inventing Abstraction* essay (PDF)](https://www.moma.org/momaorg/shared/pdfs/docs/archives/InventingAbstraction_GLowry_359_363.pdf)
- [Bertens, *Modeling the art historical canon* (Leiden)](https://scholarlypublications.universiteitleiden.nl/access/item:3454155/download)
- [MoMA: From a Sketch to a Canon](https://www.moma.org/interactives/moma_through_time/1930/from-a-sketch-to-a-canon/)
- [Related Companies: Dataland opens 20 June 2026](https://www.related.com/press-releases/2026-04-23/dataland-museum-ai-arts-opens-public-saturday-june-20-2026)
- [La Biennale: In Minor Keys](https://www.labiennale.org/en/news/biennale-arte-2026-minor-keys-0)
- [Meisterwerke muhammedanischer Kunst (Wikipedia)](https://en.wikipedia.org/wiki/Meisterwerke_muhammedanischer_Kunst), [Manazir Journal article](https://bop.unibe.ch/manazir/article/view/8391)
