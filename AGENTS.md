# Agent rules
- Editable site copy/images live in src/content/siteContent.ts; pages read from it instead of hardcoding text (owner edits content without touching layout code).
- Deployed via GitHub Pages workflow; vite base comes from BASE_PATH and BrowserRouter uses BASE_URL (site served from a repo sub-folder).
