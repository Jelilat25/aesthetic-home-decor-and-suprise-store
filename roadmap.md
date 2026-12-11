# Current tasks

- [x] Phase 1 inspection: verified the existing Lovable Cloud connection, live stock read (HTTP 200), stock RLS/grants, and server-only stock function execution; no records changed.
- [ ] Phase 1 separate-account foundation: owner confirmed the destination is empty and supplied its project dashboard link; no schema export is needed. Blocked on authorised access to that external account or owner-applied manual setup and verification; current database tools only reach Cloud. Manual checklist: docs/Separate-Database-Setup.md. Preserve the current Cloud connection meanwhile.
- [ ] Phases 2–7 (accounts, orders/tracking, admin dashboard, Paystack test payments, Resend emails, final testing) — explicitly deferred until the owner requests each phase.

- [x] Create a comprehensive owner handbook in Markdown and PDF, covering every repository file, editing examples, publishing, current limitations and future payments/communications/AI support (docs/Jelilat-Decor-Website-Handbook.md and .pdf; 47 pages, visually checked; all 28 existing tests passed).

- [x] Reduce the home featured collection and add a fixed round Shop Now link on Home and About.

- [x] Add search-friendly page titles, descriptions, canonical links and structured data.
- [x] Generate a GitHub Pages sitemap containing all public products.
- [x] Allow search and AI crawlers and publish an AI-readable llms.txt guide.
- [x] Keep cart, checkout and missing pages out of search results.
- [x] Point search listings at the published address https://jelilat25.github.io (written once in src/content/siteContent.ts).
- [x] Social icons (Follow Us, footer, Contact) and Contact Us page with Formspree form.
- [x] Formspree link, phone number, Instagram, TikTok, LinkedIn and WhatsApp links.
- [ ] Add Facebook and YouTube page links — owner will add them in src/content/siteContent.ts.
- [ ] Replace the placeholder address "Lagos, Nigeria" with the full street address.
- [ ] Add Statcounter visitor tracking — placeholder is in place at src/lib/visitorTracking.ts; waiting for the project number and security code to paste in.
- [x] Wishlist page, stock limits, "Not available" for sold-out items, sale discounts
- [x] Automatic stock drop after an order — stock is kept online, the order function takes it out, puts it back if the email fails, and refuses orders for items that sold out
- [ ] Owner to check the test order email in Formspree (order JD-261211-SC6VL2) and delete it
- [ ] Real payments (card/transfer) so an order is confirmed by payment, not by the form alone
- [x] Shipping by Nigerian state, heavy-item extra, "we will contact you" switch, order numbers + Formspree order details
