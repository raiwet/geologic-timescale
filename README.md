# Geologic Timescale

The whole timescale to tap through, a place to look up ages and names, lanes of what was going on and when, and practice for learning it.

Live at **[raiwet.ca/geologic-timescale](https://raiwet.ca/geologic-timescale/)**, served by GitHub Pages from `docs/`.

## Files

| File | What it is |
| --- | --- |
| `docs/index.html` | The page, and the Guide |
| `docs/assets/css/style.css` | This tool's own styles |
| `docs/assets/js/units.js` | Every unit, with its age and colour. **Made by a script: don't edit it by hand** |
| `docs/assets/js/scale.js` | The units as a tree, reading what's typed, how likely an age is to be in each, and older charts |
| `docs/assets/js/facts.js` | Where each name comes from, what each time is known for, names that aren't on the chart, and memory aids |
| `docs/assets/js/history.js` | What was going on, and when: the lanes in Timelines. To add an event, start here |
| `docs/assets/js/spikes.js` | The golden spikes, and the outline of the land |
| `docs/assets/js/figures.js` | The drawings |
| `docs/assets/js/quiz.js` | The practice questions |
| `docs/assets/js/app.js` | The page itself |
| `tests/make-units.py` | Makes `units.js` from the ICS's data |

## When a new chart comes out

The ICS updates its chart about once a year ([stratigraphy.org/chart](https://stratigraphy.org/chart)). To move to a new one:

1. Run `tests/make-units.py` (the top of the file says how).
2. In `scale.js`, add the old one's period ages to `CHARTS`, so ages can be moved from it.
3. Look over `facts.js`: a few of the old names there have ages typed in, to match a line.
4. Update the ages in the first test from the printed chart, and run the tests.

`make-units.py` puts right two slips in the data file (June 2026): the Aquitanian's start, which is 23.03 there and 23.04 on the printed chart, and the Pridoli, which is an epoch. Check if they still need it.

## Links

- `?at=385`: looks up an age. Anything the box takes works: `1.8 Ga`, `66 ± 0.5`, `100 to 95`
- `?unit=frasnian`: opens one unit

## Where the numbers come from

- **Ages, errors and colours:** the International Commission on Stratigraphy's chart, version 2026/06, from [its own data](https://github.com/i-c-stratigraphy/chart) (CC BY 4.0).
- **Golden spikes:** the ICS's [list](https://stratigraphy.org/gssps). One longitude there had its sign the wrong way round (the Aeronian's), and one year didn't match (the Darriwilian's, 1997). The Valanginian's isn't on that list yet: it was written from general knowledge, so check it.
- **Temperature and CO₂:** the middle and the 16th to 84th percentiles from [PhanDA](https://github.com/EJJudd/PhanDA) (Judd and others, 2024, *Science*; CC BY 4.0).
- **Magnetic flips:** the 2020 timescale (Ogg, in Gradstein and others), as listed in [PmagPy](https://github.com/PmagPy/PmagPy).
- **Older charts:** the 1983 (DNAG) and 1999 GSA charts, GTS2004, GTS2012, and ICS 2023/09. Not every number on the scanned 1983 chart could be read, so its Paleozoic ages are from general knowledge.
- **The land:** Natural Earth, 1:110 million, simplified.
- **Extinctions:** the shares of species are from Barnosky and others (2011).
- **Aphebian, Helikian and Hadrynian:** Stockwell's scheme (GSC Paper 72-52), rounded.
- **Trans-Hudson, Seabee and the Athabasca:** published dates, rounded.
- **Names, the other events, life, ore and Saskatchewan's rocks:** written from general knowledge and rounded. They weren't checked one by one. Saskatchewan's younger rocks are given by age (Givetian and so on), so they move with the chart.

How likely an answer is assumes the date's error is a bell curve, and adds the error of the chart's own line (taken as 2σ).

## Tests

The tests check that it opens without errors, can be installed, works offline, opens its Guide, and does its job. They run on GitHub after every push.

To run them on your own computer (needs Node):

```
cd tests
git clone https://github.com/raiwet/raiwet.github.io .site
npm ci
npx playwright install chromium
npx playwright test
```

## Shared files

It also loads files shared by all the tools from the main site (raiwet.github.io), by
dated release. This one uses **2026-12-23**:

- `/projects/assets/css/2026-12-23/`: `tool.css` (the base look), `popup.css` (the Guide pop-up) and `scroll.css` (scroll bars)
- `/projects/assets/js/2026-12-23/`: `look.js`, `remember.js`, `pin.js`, `guide.js`, `popup.js`, `install.js`, `store.js`, `files.js` (saving) and `learn-parts.js` (only its `Draw`)

To move it to a newer release, change `2026-12-23` in `docs/index.html`, `docs/sw.js` and the test file, and check
the tool still looks and works right. Details are in the main site's `docs/projects/assets/README.md`.

What you type is kept until the tab is closed, and never sent.
