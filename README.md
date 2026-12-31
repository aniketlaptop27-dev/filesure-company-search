# FileSure company search

Live: https://filesure-company-search-sigma.vercel.app/

More detail: [ARCHITECTURE.md](ARCHITECTURE.md) (how the parts connect) and
[BUILD_LOG.md](BUILD_LOG.md) (what was built, in what order).

A search page for 600 made-up Indian companies. It is for CAs, lawyers and business
owners who need to find one exact company, even if they misspell the name, only know
an old name, or have part of the CIN.

Plain HTML, CSS and JavaScript. No framework, no backend, no build step.

## Screenshots

**First visit**

| Desktop | Mobile |
|---|---|
| <img src="docs/screenshots/desktop-landing.png" alt="First visit on desktop: an empty search box with three example searches" width="620"> | <img src="docs/screenshots/mobile-landing.png" alt="First visit on mobile: the search box, filters and button are stacked" width="200"> |

**Half a name typed ("manthan logi")**

| Desktop | Mobile |
|---|---|
| <img src="docs/screenshots/desktop-half-typed.png" alt="Seven Manthan Logistics companies in a table on desktop" width="620"> | <img src="docs/screenshots/mobile-half-typed.png" alt="The same companies as stacked entries on mobile" width="200"> |

## How search works

**Cleaning up text.** Names are compared in lowercase, without punctuation. "Pvt" counts
as "Private" and "Ltd" as "Limited". "Private", "Limited" and "India" affect the order
of results but never rule a company out. Spaces are removed from CINs. The page always
shows the original text from the CSV.

**Ranking.** Best match first:

1. Exact CIN, then the start or end of a CIN
2. Exact current name
3. Exact former name
4. Current name starts with what was typed
5. Current name contains the typed words
6. Close spelling of a current name
7. Partial or misspelt former name

Ties go to the closest ending (Private Limited, then Limited, then India), then the
oldest company.

**Typos.** The page keeps a list of every word used in the company names. If a typed
word isn't in the list and doesn't start a word in it, it is swapped for the closest
word: up to 1 mistake for words of 4 to 7 letters, up to 2 for longer ones. If that finds
nothing, the whole search is compared with whole names, which catches "manthanlogistics".
The page then asks "Did you mean ...?".

**Extra words.** If a search has a complete company name with other words around it, such
as "manthan logistics karnataka", the page searches for the name, says what it left out,
and offers the State filter if the words were a state.

**Mistakes in a CIN.** If a CIN matches nothing, the page shows the closest one, up to 2
mistakes away. It reads the letter O as zero, and I or L as one. This needs at least 10
characters, because shorter numbers could be close to several companies.

**Former names.** Any company with an old name shows "formerly ..." under its name. If
the old name is why it was found, the row also says "found by this old name".

## Files

| File | Job |
|---|---|
| `index.html` | Page structure |
| `css/style.css` | Design, including the phone layout |
| `data/companies.csv` | The company data |
| `js/app.js` | Connects the page to the other parts |
| `js/load.js` | Fetches and reads the CSV |
| `js/normalise.js` | Cleans up names and CINs |
| `js/spelling.js` | Corrects typos and suggests names |
| `js/search.js` | Finds and ranks matches |
| `js/filter.js` | Applies the State and Status filters |
| `js/render.js` | Draws the results table |
| `js/messages.js` | Writes the results count, hints and error messages |
| `js/address.js` | Keeps the search in the page address, so it can be shared |
| `js/keyboard.js` | Handles Esc and closes the results dropdown |
| `tests/searches.html` | Types the test searches into the real page and checks the rows |
| `tests/index.html` | Test page for each part on its own |
| `tests/tests.js` | The checks that page runs |
| `fonts/` | Inter and Source Serif 4, with their licences |
| `favicon.svg` | Browser tab icon |
| `ARCHITECTURE.md` | How the parts connect |
| `BUILD_LOG.md` | What was built at each stage |
| `docs/` | Design reference, test searches, diagram and screenshots |
| `vercel.json` | Tells browsers to keep the fonts for a year |

## Run it

In the project folder:

    python3 -m http.server 8000

On Windows, use `py -m http.server 8000`. Then open http://localhost:8000/

Double-clicking `index.html` won't work, because browsers block the CSV that way.

## Run the tests

With the server running, open these. Each shows how many checks passed.

- http://localhost:8000/tests/searches.html
- http://localhost:8000/tests/

## Decisions

- **My own matching, not Fuse.js.** I compared them on 273 names with one typo each. Mine
  found the right companies for all 273. The best Fuse.js setup I tried got 259, and the
  other 14 included extra companies. It would also add about 9 KB, and I'd still need my
  own ranking and CIN matching.
- **Exact former names rank above similar current names.** My first plan put all old-name
  matches last. That hid companies that used to have the exact name typed.
- **Search first, then filter.** This lets the page say "Remove State: Delhi (7 results)"
  when a filter hides everything.
- **No typing delay (debounce).** Most searches take under 20 ms on my test machine, so a
  delay would only make the page feel slower. Only the screen reader message waits for a pause.
- **Results update as you type, and the Search button stays.** Some people look for a
  button, and on phones it closes the keyboard.
- **Fonts are stored in the project, not loaded from Google.** The page no longer waits
  for another site before it can show text.

## Known limitations

- A typo that spells another word in the list is not caught.
- Words under 4 letters are not corrected, and neither are mistakes in a CIN shorter than 10 characters.
- CIN search matches the start or end of the number, not the middle.
- A state typed in the search box is not applied by itself. The page offers it as a filter.
- Long result lists are not split into pages.
- All the data loads in the browser. That is fine for 600 companies, but a full company
  register would need a search server.
- The automated tests were run in Chromium only, not Firefox or Safari.
