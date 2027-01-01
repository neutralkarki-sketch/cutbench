# RollCheck

[Compare a roster and submissions](https://neutralkarki-sketch.github.io/cutbench/rollcheck/) · [Report a problem](https://github.com/neutralkarki-sketch/cutbench/issues/new?title=RollCheck%20feedback) · MIT

A teacher can copy the roll numbers from a class spreadsheet and an assignment form, then get a follow-up list without sorting either sheet or writing lookup formulas. The tool runs locally in the browser. No accounts, storage, analytics or uploads. Only use synthetic examples when submitting public feedback.

## Try it

Select **Try example** or paste these two lists without headers. Include a name after a tab if available.

Roster

```text
001	Asha
002	Bina
003	Dev
004	Kiran
005	Tara
```

Submissions

```text
००१	Asha
003
003
004	Kiran
009
```

Both lists have five rows, but **002 and 005** are missing. **003** occurs twice, **009** is outside the roster, and **001 and 004** match. Select any count to see original row numbers. **Copy missing IDs** includes the full group across pages. **Export all CSV** includes all groups. Check exceptions and possible ID typos before contacting anyone.

## Matching and limits

- Use stable IDs, one per line. No spaces, commas, double quotes, semicolons or hidden controls in IDs. Skip headers. Blank lines are ignored but count towards source row numbers. Paste tab-separated columns directly from a spreadsheet. No CSV import.
- Leading zeros matter. English and Nepali digits match. Case matters unless you enable **Ignore letter case**. IDs use NFC Unicode normalization. Names never determine an ID match. Different nonblank names for one ID trigger review, ignoring case and extra spaces.
- One result per distinct ID. Unrecognized IDs always go to Unknown, including duplicates. Repeated roster IDs, repeated submissions for known IDs and conflicting names go to Review. Review rows without a submission need manual follow-up. Missing and Matched contain only unambiguous roster entries. No assessment of the submitted work itself.
- Each list accepts up to 10,000 entries and one million characters. IDs can have up to 120 characters, names up to 160. Confirm an empty response list explicitly. Changing the input dismisses the old report.
- Import ID columns as text to preserve zeros and long numbers. Formula-like fields get an apostrophe prefix for spreadsheet export and copying. Clear your clipboard and handle exported lists as private data.
- Clear both lists after use. The tool does not save sessions.

## Development

Run `python3 -m http.server 8000` in this folder and visit `http://localhost:8000/`. Serve the directory over HTTP so browser modules can load. No build or dependencies. Run `node --test` with Node 22 or later. For a manual smoke test, try the example, check the four groups, copy IDs, inspect the CSV and clear both lists. See [LICENSE](LICENSE).
