# Maison — Handcrafted Lighting, Ceramics & Furniture

## How to edit the website

| What you want to change | File to open |
| --- | --- |
| Words, photos, sections on Home & About, menu, footer, email | `src/content/siteContent.ts` |
| Products, prices, collections | `src/data/products.ts` |
| Colors and fonts | `src/index.css` (instructions at the top) |
| Browser tab title & link preview | `index.html` |

Each file starts with plain-English instructions. Change only text inside quotes.
To use your own photos, put them in the `public` folder and write `"/photo-name.jpg"`.

## Publishing on GitHub Pages

1. Push this project to a GitHub repository (branch `main`).
2. On GitHub: **Settings → Pages → Source: GitHub Actions**.
3. Every push to `main` publishes the site to `https://<your-username>.github.io/<repo-name>/`.
   Progress is visible in the **Actions** tab.

## Running on your computer

```sh
npm install
npm run dev
```
