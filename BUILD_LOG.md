# Build log

A short summary of what was built at each stage. The code was written with Claude. I set
the requirements, chose the design and the options, and tested each stage before moving on.

## What I started with

| Item | Used for |
|---|---|
| [companies.csv](data/companies.csv) | The 600 companies, from FileSure |
| [FileSure_Design_4_Editorial_Register.png](docs/FileSure_Design_4_Editorial_Register.png) | The design I picked |
| [DESIGN.md](docs/DESIGN.md) | The same design in writing: colours, fonts, sizes, phone layout |
| [TEST_SEARCHES.md](docs/TEST_SEARCHES.md) | The searches to check after each stage, with expected results |

## Stages

### 1. Plan, no code (30 December)
- Went through the CSV for problems first: shared names, old names, "Pvt Ltd" and "(India)".
- Agreed the approach, file structure and risks.
- **Changed:** exact old names moved above similar current names. My first ranking order
  failed two of my own test searches.

### 2. Loading, cleaning and plain search (30 December)
- CSV loading, name and CIN cleaning, search by name, old name and CIN, and a plain table.
- Commit [dfa93b7](https://github.com/aniketlaptop27-dev/filesure-company-search/commit/dfa93b7)

### 3. Typos, filters and the design (30 December)
- Typo correction, "Did you mean", State and Status filters, and the Editorial Register look.
- Commit [de386a2](https://github.com/aniketlaptop27-dev/filesure-company-search/commit/de386a2)

### 4. Ranking check and test page (31 December)
- Compared our matching with Fuse.js and kept ours.
- Rows found by an old name now say so.
- Added a test page that types every search into the real page.
- Commit [c4504df](https://github.com/aniketlaptop27-dev/filesure-company-search/commit/c4504df)

### 5. Empty and no-results states (31 December)
- Added the length limit, and more help when a filter hides every result.
- Commit [860d96c](https://github.com/aniketlaptop27-dev/filesure-company-search/commit/860d96c)

### 6. Phone layout and going live (31 December)
- Matched the phone layout to DESIGN.md, then deployed to Vercel.
- Commit [94352af](https://github.com/aniketlaptop27-dev/filesure-company-search/commit/94352af)

### 7. Speed (31 December)
- My first Lighthouse run on the live site gave 58 for performance.
- Moved the fonts into the project, loaded files earlier and added the missing tab icon.
- The next run gave 100 in all four categories.
- Commit [5a2bb45](https://github.com/aniketlaptop27-dev/filesure-company-search/commit/5a2bb45)

### 8. Polish (31 December)
- Asked for a review before any changes. It listed nine weak spots, and all nine were fixed.
- **Found:** typing "p" listed 521 companies, because it matched the start of "Private".
- **Found:** the page could stay on "Loading" forever if a script failed.
- Commit [f10c516](https://github.com/aniketlaptop27-dev/filesure-company-search/commit/f10c516)

### 9. Final check against the brief (31 December)
- Tested the live page with messy searches that weren't on my list.
- **Found:** a mistake in a CIN found nothing, though the brief asks for it. Extra words such
  as "manthan logistics karnataka" also found nothing.
- Fixed both, then added these documents and froze the code.

## Tests at the end

- 109 checks on the separate parts: [tests/index.html](tests/index.html)
- 36 checks on the real page: [tests/searches.html](tests/searches.html)
- Not covered: automated tests in Firefox or Safari
