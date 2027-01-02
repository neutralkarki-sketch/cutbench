# PickPack

[Try PickPack](https://neutralkarki-sketch.github.io/cutbench/pickpack/) · [Give feedback](https://github.com/neutralkarki-sketch/cutbench/issues/new?title=PickPack%20feedback) · [MIT license](LICENSE)

Turn a spreadsheet of orders into one product list for the shelves and a separate checklist for each parcel. No sign-in, tracking, uploaded order data or external dependencies.

## Example

A stationery seller has six lines in the order book. Instead of tallying each product and rewriting the items on three slips, select **Try sample** or paste this example and select **Build checklists**.

```text
Order ID | Item | Qty
A-101 | Grid notebook | 2
A-102 | Blue pen | ४
A-103 | Grid notebook | 1
A-101 | Blue pen | 3
A-103 | A4 folder | 2
A-102 | A4 folder | 1
```

1. In **Pick list**, collect 3 A4 folders, 7 blue pens and 3 grid notebooks. Check each product as you go.
2. In **Packing slips**, pack A-101 with 2 notebooks and 3 pens. A-102 gets 4 pens and 1 folder. A-103 gets 1 notebook and 2 folders. The two views track progress independently.
3. Print the selected view or save it as PDF using the browser print dialog. Slips share pages to save paper. Copy the selected table to a spreadsheet or export CSV. Both include all lines in the selected view without check marks.

## Data and limits

- Paste three tab-separated spreadsheet columns, or use a vertical bar between fields. One product per line. The optional first row accepts Order or Order ID, Item or SKU, and Qty or Quantity. Do not paste comma-separated CSV or multiline cells.
- Quantities accept English and Nepali digits, from 1 to 999999 whole pieces. Maximum 3,000 data rows and 500,000 characters per batch. No fractional units or unit conversion.
- Use unique order IDs (up to 60 characters) and consistent product names or SKUs (up to 120). Leading and trailing spaces are trimmed. Capitalization, internal spaces, digit scripts and leading zeros in IDs and names stay distinct. Include size, unit and color when they identify variants. Verify the source spreadsheet has preserved leading zeros.
- Repeated items within one order require review. For example, two rows for order A with 2 and 3 pens will show their row numbers. Correct accidental duplicates or choose **Sum repeated lines** to pack 5. Verify totals against your orders. PickPack does not check stock availability or send orders.
- Editing clears checks. Reloading or leaving the page can lose all progress. Use order references instead of personal data. Exported files, printed pages and clipboard contents remain under your control. Formula-like values receive an apostrophe prefix on export. Import ID and SKU fields as text.
- Please use synthetic examples only in public issues.

## Develop or reuse

Copy the folder, run `python3 -m http.server 8000` inside it and visit `http://localhost:8000/`. Use HTTP for JavaScript modules. Run `node --test` with Node 22 or later. The tests include a lightweight simulated interface. To check in a browser, load the example, check a product, switch views, verify the slips above and switch back. Confirm the original check remains. Edit a quantity to zero and verify the old report disappears and the row is flagged on rebuild.

Publish index.html, style.css, app.js and batch.js together on a static host. Retain the MIT notice with redistributed copies.
