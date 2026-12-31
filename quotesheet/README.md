# QuoteSheet

[Create a quotation in your browser](https://neutralkarki-sketch.github.io/cutbench/quotesheet/)

Quote a fabrication job, material order or freelance project in NPR. No registration or server-side data processing. To start your own quote, choose **Start blank**. You can also download this directory and open `index.html` offline.

1. Enter your business, customer, reference and date.
2. Add line items or paste three spreadsheet columns together using **Paste from Excel / CutBench**. The order is description, quantity, unit rate. For CutBench, enter a price per bar, choose **Copy for QuoteSheet**, open this tool and paste. Use **Replace items** to clear example items or **Append** to keep existing lines.
3. Enter an optional fixed discount in NPR. Review all fields. Add any terms in the notes field.
4. Use **Copy quote** for a message or **Print / PDF** for a customer copy. **Share tool** copies only the public link. Nothing is sent automatically.

Example with tabs between columns

```text
Square tube · 6 m	3	1200
Labor · hours	2.5	600
```

The subtotal is NPR 5,100.00. A discount of NPR 100.00 brings the amount to NPR 5,000.00. The prices are examples.

## Limits and privacy

Use up to 50 items, one currency, up to 3 decimal places for quantities and 2 for prices. Nepali and English digits are supported. Omit digit grouping separators in inputs. Each line rounds to the nearest paisa, with half a paisa rounded up. Taxes are not calculated automatically. This is a quotation tool, not a tax invoice or payment service.

The app does not save customer details. Print or copy before leaving the page. The clipboard and saved PDFs can contain customer information. Use only made-up data in public feedback.

## Develop

With Node.js 24 run `node build.js` and `node --test` from this directory. Commit the generated page with changes to its source. The implementation has no runtime dependencies.

[Feedback](https://github.com/neutralkarki-sketch/cutbench/issues/new?title=QuoteSheet%20feedback) · [MIT license](../LICENSE)
