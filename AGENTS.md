# Agent rules
- Editable site copy/images live in src/content/siteContent.ts; pages read from it instead of hardcoding text (owner edits content without touching layout code).
- Public site address lives only in brand.siteUrl (src/content/siteContent.ts); Seo.tsx and the vite build read it for canonical tags, sitemap.xml and robots.txt — never hardcode a URL elsewhere.
- Deployed via GitHub Pages workflow; vite base comes from BASE_PATH and BrowserRouter uses BASE_URL. The workflow sets base to "/" for a <user>.github.io repository and "/<repo-name>/" otherwise.
