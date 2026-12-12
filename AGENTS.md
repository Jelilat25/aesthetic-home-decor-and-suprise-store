# Agent rules
- Render the floating shop link through Layout outside the animated main on Home and About only, so it stays anchored to the viewport while scrolling.
- Editable site copy/images live in src/content/siteContent.ts; pages read from it instead of hardcoding text (owner edits content without touching layout code).
- Public site address lives only in brand.siteUrl (src/content/siteContent.ts); Seo.tsx and the vite build read it for canonical tags, sitemap.xml and robots.txt — never hardcode a URL elsewhere.
- Deployed via GitHub Pages workflow; vite base comes from BASE_PATH and BrowserRouter uses BASE_URL. The workflow sets base to "/" for a <user>.github.io repository and "/<repo-name>/" otherwise.
- Live product stock lives in the public.product_stock table and may only be changed by the place-order edge function (it takes stock, emails the order to Formspree, and puts stock back if the email fails). Browser code reads stock through src/lib/liveStock.ts and stockLeft() in src/lib/shop.ts; the `stock:` line in src/data/products.ts is only the starting number. Never write stock from the client or change product_stock from app code.
- Keep owner-applied external-database scripts in docs/database, separate from Cloud migrations; never apply them to Cloud or switch website connections before destination verification, to preserve the working shop.
