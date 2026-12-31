# Test searches for the company search page

Run every one of these after each build step. Write down what you expected and what actually happened.

All answers below were checked against companies.csv. "Pvt Ltd" in an old name counts as "Private Limited".

## Spelling mistakes
| Type this | Should find |
|---|---|
| manthan logistcs | all 7 "Manthan Logistics" companies (5 Private Limited, 1 Limited, 1 India Private Limited) |
| kaveria trading | all 6 Kaveriya Trading companies (5 Private Limited, 1 India Private Limited) |
| bluepek software | all 4 Bluepeak Software companies (2 Private Limited, 2 India Private Limited) |

## Old (former) names
| Type this | Should find |
|---|---|
| Everline Foods | Quillon Agro India Private Limited (formerly Everline Foods Pvt Ltd), U91543WB1991PTC100411 |
| Harbourly Electricals Private Limited | 3 companies. The Rajasthan company that has this name now (U78609RJ2019PTC145210). Manthan Logistics Private Limited, Telangana (U16488TG1997PTC100685), which used to have it. Vasundhra Healthcare Private Limited, Kerala (U80635KL2019PTC169733), whose old name is "Harbourly Electricals Pvt Ltd". The page must show which one has the name now and which ones used to. |
| Vasundhra Healthcare Private Limited | 3 companies. Two Kerala companies have this name now: U69439KL2013PTC117536 (Under Liquidation) and U80635KL2019PTC169733 (Active, formerly Harbourly Electricals Pvt Ltd). Westbrooke Foods Private Limited, Kerala (U42723KL2017PTC114385), used to have it. |

Close matches may appear lower down for both of these, which is fine as long as the 3 companies above come first. For Harbourly Electricals: Harbourly Electricals India Private Limited (Maharashtra), Harbourly Electricals India Limited (West Bengal), Harbourly Electricals Limited (Gujarat), and Yashodeep Foods Limited (West Bengal, formerly Harbourly Electricals Limited). For Vasundhra Healthcare: the two Vasundhra Healthcare India Private Limited companies (Delhi and Karnataka).

## Company number (CIN)
| Type this | Should find |
|---|---|
| U91543WB1991PTC100411 | Quillon Agro India Private Limited |
| u91543 wb1991 | the same company (lowercase, with a space) |
| 100411 | the same company (end of the number) |

## Name variants
| Type this | Should find |
|---|---|
| girnar infra pvt ltd | Girnar Infra Private Limited companies (Kerala and Tamil Nadu) |
| girnar infra india | Girnar Infra (India) Limited, Delhi, as well |
| bluepeak infra ltd | all 3 Bluepeak Infra companies (India Limited, India Private Limited, Private Limited) |

## Near-twins (same name, different companies)
| Type this | Check |
|---|---|
| Manthan Logistics Private Limited | 5 exact matches (Karnataka, Telangana x2, Rajasthan, Maharashtra), each clearly different by CIN, state, date and status |
| Kaveriya Trading Private Limited | 5 exact matches (Maharashtra x2, Karnataka x2, Uttar Pradesh) |

## Filters
- "manthan logistics" + State: Telangana: only the 2 Telangana companies
- "manthan logistics" + Status: Amalgamated: 3 companies
- "manthan logistics" + State: Delhi: no results, with a hint to remove the filter
- No search text + State: Kerala + Status: Strike Off: a list of 6 companies, not an error

## Odd input
- Empty search box: example searches shown, not an error
- Only spaces: treated as empty
- Only symbols, e.g. %%%###: a friendly "no results" message
- 300+ characters: layout does not break
- Nonsense, e.g. qwertyuiop: "no results" with suggestions

## Phone
- Open the live link on your phone: search bar, filters and results all readable without zooming
