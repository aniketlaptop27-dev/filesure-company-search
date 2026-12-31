# Architecture

![How the parts connect](docs/architecture.png)

The whole site is static files. There is no server code, database or build step. Each
visitor's browser downloads the company list once, then does all the searching itself.

## The three groups in the diagram

**Once, when the page opens.** `load.js` downloads `companies.csv` and turns each row into
a company object. Each object keeps the original text for showing, and a cleaned copy for
matching. The cleaning happens once, so it doesn't slow down typing.

**Every time you type or change a filter.** `app.js` runs the same steps in the same order:
read the form, search, filter, draw. It is the only file that knows about all the others.

**Helpers.** `normalise.js` is used on both the company names and the typed text, so both are
cleaned by the same rules. `spelling.js` builds its word list from the company names, so it
needs no separate dictionary.

## One search, from start to finish

Someone types `manthan logistcs` and picks **Telangana**.

1. `app.js` reads the box and the filters.
2. `search.js` checks whether the text looks like a CIN. It has no digits, so it is a name.
3. `normalise.js` cleans it and splits it into words: `manthan`, `logistcs`.
4. `spelling.js` knows "manthan". It doesn't know "logistcs", and the closest word is "logistics".
5. `search.js` finds 7 companies and ranks them.
6. `filter.js` keeps the 2 in Telangana.
7. `messages.js` writes "2 companies found. Did you mean Manthan Logistics?".
8. `render.js` draws the 2 rows and highlights the matching words.
9. `address.js` puts the search in the page address, so the link can be shared.

## When a search finds nothing

`search.js` tries these in order and stops at the first that works:

1. Correct each word.
2. Look for a complete company name inside a longer search.
3. Compare the whole search with whole names.

If all three fail, `messages.js` explains why and what to try next. A CIN has its own
version: exact, then start or end, then the closest CIN.

Filtering comes after searching on purpose. The page still has the full results, so it can
say how many would appear without a filter.

## What can go wrong

| Problem | What happens | How it is checked |
|---|---|---|
| The CSV fails, is empty or gets stuck | A message and a "Try again" button | The test page covers a missing and an empty file |
| A script fails, or JavaScript is off | "The search could not start" with a reload link | Checked by hand in a browser |
| Typo correction picks the wrong word | "Did you mean" shows what was searched for | Tests make every kind of one-letter mistake in every word |
| A name that doesn't exist gets "corrected" to a real company | It finds nothing instead | Tests try every pairing of name words that no company uses |
| Someone types code into the box | It is shown as plain text and never run | `render.js` and `messages.js` never use `innerHTML` |

## If this had to grow

600 companies is a small download. A full company register would not fit in a browser, so
the searching would move to a server. The cleaning and ranking rules could move with it.
The page, filters and messages could stay mostly as they are.
