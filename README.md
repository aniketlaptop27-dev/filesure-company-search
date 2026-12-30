# FileSure company search

Search 600 made-up Indian companies by current name, former name or CIN.
Plain HTML, CSS and JavaScript, with no framework, backend or build step.

## Run it

    python3 -m http.server 8000

On Windows, use `py -m http.server 8000`. Then open:

- http://localhost:8000/ for the search page
- http://localhost:8000/tests/ for the tests

Opening `index.html` by double-clicking does not work, because browsers block
a page opened that way from loading the CSV.

## Files

| File | Job |
|---|---|
| `index.html` | Page structure |
| `css/style.css` | Styling (plain for now) |
| `data/companies.csv` | The company data |
| `js/load.js` | Fetches and parses the CSV |
| `js/normalise.js` | Cleans up names and CINs for matching |
| `js/search.js` | Finds and ranks matches |
| `js/render.js` | Draws the message and the table |
| `js/app.js` | Connects the search box to the other parts |
| `tests/` | Test page |

## Ranking

1. Exact CIN, then the start or end of a CIN
2. Exact current name
3. Exact former name
4. Current name starts with the search
5. Current name contains the words
6. Former name contains the words

Ties go to the closest ending (Private Limited, Limited, India), then the oldest company.

An exact former name ranks high on purpose: someone who types a company's full
old name most likely wants that company, not one with a similar name.

## Not built yet

Typo tolerance, State and Status filters, and the final design.
