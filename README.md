# CutBench

**[Open the cutting planner](https://neutralkarki-sketch.github.io/cutbench/)** · Runs in your browser. No account, installation or file upload.

Estimate how many identical bars or pipes a job needs. Paste a parts list from a spreadsheet, see a layout for each bar, copy a supplier request and print a cutting sheet. Enter an optional price per bar to calculate the material subtotal in Nepali rupees.

[![CutBench sample layout for eleven parts using three six-metre bars with a three-millimetre kerf.](preview.png)](https://neutralkarki-sketch.github.io/cutbench/)

[Report a problem or suggest an improvement](https://github.com/neutralkarki-sketch/cutbench/issues/new/choose) in English or Nepali. Please use example data only.

**More free tools** — [QuoteSheet · create an NPR quotation](https://neutralkarki-sketch.github.io/cutbench/quotesheet/) · [AnkaBridge · convert digits](https://neutralkarki-sketch.github.io/anka-bridge/)

**[PickPack · prepare shop orders](https://neutralkarki-sketch.github.io/cutbench/pickpack/)** — Paste spreadsheet rows to total stock across orders and print packing slips for each parcel. [Example and source](pickpack/)

**[RollCheck · find missing submissions](https://neutralkarki-sketch.github.io/cutbench/rollcheck/)** — Paste a class roster and form responses to copy outstanding IDs and flag duplicates. [Example and source](rollcheck/)

## From cutting plan to quotation

Enter the price per bar, then choose **Copy for QuoteSheet** and **Open QuoteSheet**. Choose **Start blank**, paste the line into **Paste from Excel / CutBench**, and choose **Replace items**. Add labor or other costs before printing. The projects exchange data only through your clipboard.

[Read the QuoteSheet documentation](quotesheet/README.md)

## Try an example

Use 6,000 mm bars and a 3 mm kerf. Select **Paste list**, paste these two columns, then select **Replace list**.

```text
Length (mm)    Qty
2200           4
1450           4
800            3
```

The 11 pieces require **3 bars**. The first two have matching layouts with 141 mm left on each. The third has 685 mm left. The check is 17,000 mm of parts + 33 mm of kerf + 967 mm of offcuts = 18,000 mm.

You can also paste lines like `२२०० × ४`. Use a decimal point and omit thousands separators. A comma separates length from quantity. The new list replaces the previous one only after the dimensions pass validation.

## Read the plan

- Use one material and cross-section per job. All source bars have the same usable length. Each row describes a finished piece length and quantity.
- Repeated layouts are shown once. Follow the listed quantities for **each** bar in the group. The diagram illustrates the sequence. Use the printed dimensions for measurement.
- Yield is total finished length divided by purchased length. Offcuts exclude saw loss. Cost uses whole bars and excludes labor, taxes and delivery.
- CSV contains one row per piece in cut order. The part number is the one-based input row. The remaining length is measured after that step. Use **Print / PDF** to keep a paper or PDF copy. Jobs are held in memory, so export before closing the page.
- **Copy request** prepares text for a supplier. Review the profile and quantities before sending. No message is sent by the app.

## Assumptions and limits

This is a planning aid for straight cuts. Stock ends are usable. Each cut consumes the full kerf unless the last piece ends at the factory edge and needs no cut. A gap smaller than a full kerf is rejected. Account for trimming, workholding, tolerances and machining allowances separately. Check the plan before buying or cutting material.

Up to 50 rows and 500 pieces in the browser. Lengths are in mm to one decimal place. Integer tenths avoid floating-point fit errors. Two decreasing-size greedy methods produce candidate layouts. Jobs with up to 32 pieces can also use a bounded search of up to 50,000 states. A minimum is reported only if a lower bound is reached or all smaller possibilities are excluded. Other results are labeled estimates. The objective is the number of bars, not the distribution of reusable offcuts.

## Development

Node.js 24, no package installation. Edit the files in `src/`, then run

```sh
node build.js
node --test
```

Open the generated `index.html` directly in a browser. It contains the complete offline app. Keep it in sync with source changes. The published copy lives on the `gh-pages` branch. Copy the tested page to that branch when releasing a new version.

To report a bug, [open an issue](https://github.com/neutralkarki-sketch/cutbench/issues) with anonymized dimensions, kerf, quantities and the result you expected. Include a regression test with changes to the planner. The unit suite includes an independent exhaustive check of 300 small jobs.

[MIT license](LICENSE)
