# FileSure company search

Search 600 made-up Indian companies by current name, former name or CIN.
Plain HTML, CSS and JavaScript, with no framework, backend or build step.

## Run it

    python3 -m http.server 8000

On Windows, use `py -m http.server 8000`. Then open:

- http://localhost:8000/ for the search page
- http://localhost:8000/tests/searches.html to run every search in the test list on the real page
- http://localhost:8000/tests/ for checks on each separate part

Opening `index.html` by double-clicking does not work, because browsers block
a page opened that way from loading the CSV.

## Files

| File | Job |
|---|---|
| `index.html` | Page structure |
| `css/style.css` | The "Editorial Register" look, including the phone layout |
| `data/companies.csv` | The company data |
| `fonts/` | Inter and Source Serif 4, with their licences |
| `favicon.svg` | The browser tab icon |
| `vercel.json` | Tells browsers to keep the fonts for a year |
| `js/load.js` | Fetches and parses the CSV |
| `js/normalise.js` | Cleans up names and CINs for matching |
| `js/spelling.js` | Corrects typing mistakes and suggests names |
| `js/search.js` | Finds and ranks matches |
| `js/filter.js` | Applies State and Status, and counts results without them |
| `js/render.js` | Draws the table, highlights and badges |
| `js/messages.js` | Writes the results count, "Did you mean" and no-results help |
| `js/keyboard.js` | Esc key, and closing the results dropdown |
| `js/address.js` | Keeps the search in the page address |
| `js/app.js` | Connects the page to the other parts |
| `tests/searches.html` | Types every search from the test list into the real page and checks the rows |
| `tests/index.html`, `tests/tests.js` | Checks each part on its own |

## Ranking

1. Exact CIN, then the start or end of a CIN
2. Exact current name
3. Exact former name
4. Current name starts with the search
5. Current name contains the words
6. Close spelling of a current name
7. Partial or misspelt former name

Ties go to the closest ending (Private Limited, Limited, India), then the oldest company.

An exact former name ranks high on purpose: someone who types a company's full
old name most likely wants that company, not one with a similar name.

## Why no search library

Fuse.js 7.5.0 was tried on this data. Tuned, and given the cleaned-up names, it finds the
same companies for the test searches. It was left out because it would add about 9 KB
compressed and still need our own cleaning, ranking, CIN matching and "Did you mean".

## Spelling mistakes

Every word used in the company names goes into a list. A typed word that is in the
list, or starts a word in it, is left alone. Any other word is swapped for the
closest word in the list, if it is close enough: 1 mistake for words of 4 to 7
letters, 2 for longer ones. Shorter words are never changed.

A typo that happens to spell another word in the list is not caught.
