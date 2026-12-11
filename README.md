# Jelilat Decor — Website Owner Guide

## Complete editing handbook

- [Read the detailed handbook on GitHub](docs/Jelilat-Decor-Website-Handbook.md)
- [Preview or download the PDF handbook](docs/Jelilat-Decor-Website-Handbook.pdf)

The handbook explains every customer page and tracked project file, editing
examples, deletion risks, prices, discounts, shipping, live stock, Formspree,
GitHub publishing, and future payments, customer messages and AI support.
The PDF is a snapshot; editing the Markdown does not automatically regenerate it.

## How to edit the website

| What you want to change | File to open |
| --- | --- |
| Words, photos, sections on Home & About, menu, footer, email | `src/content/siteContent.ts` |
| Products, prices, collections | `src/data/products.ts` |
| Colors and fonts | `src/index.css` (instructions at the top) |
| Browser tab title & link preview | `index.html` |

The main content/data files contain plain-English editing instructions. Keep
quotes and punctuation intact for text; numbers and true/false switches have no
quotes. See the handbook for examples and fixed-length layout precautions.
For the intended root-domain website, photos in `public` can use `"/photo-name.jpg"`.
Subfolder deployments need image-path and canonical/sitemap checks.

Live stock is online in Lovable Cloud, not an editable GitHub stock count.
The product `stock:` field is only the starting/fallback count. Checkout currently
confirms an order request sent to Formspree, not a payment. Payments, automatic
customer emails/SMS and AI support are not yet implemented; WhatsApp links only
open a conversation. The footer newsletter and legal links remain placeholders.

## Publishing on GitHub Pages

1. Push this project to a GitHub repository (branch `main`).
2. On GitHub: **Settings → Pages → Source: GitHub Actions**.
3. Every push to `main` publishes once Pages is enabled. A `<username>.github.io`
   repository serves the root address; other repositories normally use a
   `/<repo-name>/` subfolder. Progress is visible in the **Actions** tab.
4. Use a separate branch for changes you do not want published yet.

GitHub Pages publishes the frontend only. It does not deploy Lovable Cloud
functions or apply database migrations; source backups also exclude live stock,
Formspree records and private service secrets. Verify the Git connection and
actual published address in your own account before relying on a release.

## Running on your computer

```sh
npm install
npm run dev
```
