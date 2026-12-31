# Design reference: "Editorial Register"

Reference image: `FileSure_Design_4_Editorial_Register.png` (desktop, 1440 px wide).
This file records the exact look so it can be rebuilt faithfully.

## Feel
A printed company register: warm paper background, dark ink, serif headlines, a dense data table,
thin rules between rows. Calm and trustworthy for CAs, lawyers and business owners. No shadows,
no gradients, no rounded "app" cards.

## Colours
| Token | Hex | Used for |
|---|---|---|
| Paper (page background) | `#FBF7EF` | whole page |
| Ink (primary text, borders of search bar, Search button) | `#2A2118` | headings, company names, 2 px rules |
| Body text | `#3A3026` | table cells |
| Secondary text | `#5C5142` | intro text, results summary |
| Muted text | `#7A6E5C` | table headers, "formerly …", tagline |
| Row rule | `#E7DFD0` | 1 px line between table rows |
| Input background | `#FFFFFF` | search field |
| Match highlight | `#F6E3A8` | matched part of the company name |
| Status: Active | `#2F6B3A` | outline badge (text + 1 px border same colour) |
| Status: Amalgamated | `#6B6457` | outline badge |
| Status: Strike Off | `#9A5B0B` | outline badge |
| Status: Under Liquidation | `#A3302A` | outline badge |

## Type
- Serif (logo, hero headline, company names): a book serif such as **Source Serif 4** or **Lora** (Google Fonts). Mockup used DejaVu Serif.
- Sans (UI, table cells, labels): **Inter**.
- Mono (CIN): any monospace, e.g. **JetBrains Mono** or the system mono, 13 px.

| Element | Font | Size | Notes |
|---|---|---|---|
| Logo "FileSure" | serif | 26 px | next to tagline "THE COMPANY REGISTER" (sans, 14 px, letter-spacing 0.08em, muted) |
| Hero headline | serif | 38 px, line-height 1.15 | "Look up any company, / even if you're not sure of the spelling." |
| Intro text | sans | 14 px, line-height 1.6 | right column beside headline |
| Search input text | sans | 18 px | |
| Results summary | sans | 14 px | "7 companies found. Did you mean …?" |
| Table header | sans | 12 px, letter-spacing 0.07em, uppercase, muted | COMPANY · CIN · STATE · INCORPORATED · PAID-UP · STATUS |
| Company name | serif | 17 px | matched text gets highlight background, 0 2px padding |
| Former name | sans italic | 12.5 px, muted | "formerly Harbourly Electricals Private Limited" under the name |
| Other cells | sans | 14 px | paid-up right-aligned (₹6 L, ₹4.29 Cr) |
| Status badge | sans | 12.5 px | outline only, 4 px radius, padding 3px 9px |

## Layout (desktop)
- Page side padding 72 px.
- Header: logo + tagline on one baseline, padding 28 px top/bottom, **2 px ink rule** underneath.
- Hero: two columns (headline left, intro text right, aligned to bottom), 36 px below the header.
- Search bar: one joined block with a **2 px ink border**, square corners: [search input (grows)] | [All states ▾] | [Any status ▾] | [Search button, ink background, paper-coloured text]. Dividers between parts are 2 px ink.
- Results summary line 14 px under the bar.
- Table: full width, header row then rows separated by 1 px `#E7DFD0` rules, cell padding 16px 12px.
- Dates shown as "25 Apr 1994". Capital shown in lakh/crore.

## States not in the image (same style)
- Empty (nothing typed): short line of 3–4 example searches as underlined ink links
  (a misspelling, a former name, a CIN).
- No results: serif line "No company matches “…”." then sans suggestions: check spelling,
  remove a filter (show how many results that would give), search by CIN, "Did you mean …?".
- Very long input: field never grows taller; text scrolls inside it.

## Phone (under ~700 px)
- Header and hero stack; headline drops to ~28 px.
- Search bar stacks: input full width, then the two filters side by side, then a full-width Search button.
- Table becomes stacked entries: name (serif) + status badge on top, then CIN, then
  "State · Incorporated · Paid-up" on one muted line, former name in italics, rule between entries.
