# Darby Desk — Patents & Business

Compare the geographic reach of a patent family with activities described in annual reports. Read two passages side by side, then record a dated reason for linking those specific records.

Open **index.html** in a modern browser with the neighboring files intact. The desk runs offline from disk. No server, account, network requests, telemetry, AI service or package installation is needed. The included examples are entirely fictional.

## First review

1. Choose company CO1, patent office JP and operating country JP. Select P02 and D01 to read the evidence behind their existing link.
2. Enter 2025-03-09 under **Available through**. Both passages are visible. The link appears the next day, when the example review was recorded.
3. Clear filters. Choose company CO2 and compare the German grant event with the 20-F passage. Add a reason if the evidence warrants a connection.
4. **Save full project** downloads all facts and recorded links, including those outside the current filters. Reopen that JSON to continue. Save before closing the tab. An unrecorded reason, selection and filter choices are temporary.

## Bring your own evidence

Start from **CSV template**. Use a UTF-8, comma-separated file with a header and one row per patent event or disclosure passage and country. Quote fields containing a comma, newline or double quote and double any embedded quotes. Column order can vary. All fields except the conditional family field are required.

| Column | Meaning |
| --- | --- |
| id | Unique evidence row ID. Give distinct IDs to separate country mentions. |
| type | One of patent, 10-K, 20-F or report. |
| company_id | Reviewed company identifier. Resolve subsidiaries and aliases before import. |
| company | Organization name as recorded in that source. |
| hq | Two uppercase letters for the headquarters country. |
| market | Two uppercase letters for the patent office or the operating country mentioned in the disclosure. |
| document | Publication number, filing accession or report identifier. |
| family | Stable family ID for a patent event. Leave empty for disclosures. |
| event_date | Event or report date in YYYY-MM-DD format. |
| available | Date the evidence became available in YYYY-MM-DD format, on or after event_date. |
| title | Short description of the event or discussion. |
| source | Source locator including section, page or register entry. Rendered as plain text. |
| passage | Supporting excerpt or observation. |

Row, company and family IDs are case-sensitive. Use up to 96 ASCII letters, digits, underscores, periods, colons or hyphens, beginning with a letter or digit. Country and office codes are checked for shape only. Limits are 2 MiB per file and serialized project, 2,500 facts, 5,000 reviews, 4,000 UTF-16 code units per passage, 1,200 per source and 600 per other field.

## How links work

The independent ledger in **ledger.js** validates facts and reviews before replacing the session. CSV starts a fresh ledger without links. The saved JSON envelope uses format **patent-ledger/1**, a fictional flag, a facts array and a links array. Each link contains the patent row ID, disclosure row ID, review date and analyst reason under the keys `patent`, `disclosure`, `reviewed` and `reason`.

Only rows with identical company IDs qualify for pairing. Names alone never create links. A review date must cover both availability dates. The historical filter checks those supplied dates, including the selected day. It leaves the company and geography filter menus populated from the whole project. This is a reading aid, unsuitable for blinded forecasting evaluations.

The patent list uses the chosen company and office. Selecting a patent narrows the disclosure list to that company within the operating-country filter. The reviewed pairs section covers all pairs within the filters. Links can be removed. Keep dated exports if you need revision history.

## Limits and verification

Supply pre-extracted records. The desk does not retrieve filings, establish legal status, resolve ownership, verify analyst identity or infer actual product use. Treat source text and downloaded JSON as sensitive when appropriate. Exported data is unencrypted.

Run the dependency-free ledger tests with Node.js 22 or later.

```sh
node --test ledger.test.js
```

## License

Apache License 2.0. Imported records remain subject to their original terms.
