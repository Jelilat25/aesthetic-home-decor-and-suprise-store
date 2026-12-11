# Jelilat Decor
## Website ownership & editing handbook

Prepared for Jelilat Oluwatosin Abdullateef • 11 December 2026 • Version 1

A practical guide to the website that exists today: what visitors see, where each part lives in GitHub, how to edit it, what deletion changes, how to publish safely, and how to plan payments, customer messages and AI support.

**Read this first:** this is a source-code editing guide, not a promise that every feature has an admin screen. Most content, prices and shipping settings are edited in files. Live stock is separate online data. Payments and automatic customer emails/SMS are not installed. WhatsApp links already open a conversation, but do not automatically send messages.

**Where to keep this guide:** the GitHub project contains `docs/Jelilat-Decor-Website-Handbook.md` (read and edit in the browser) and `docs/Jelilat-Decor-Website-Handbook.pdf` (download or preview). The PDF is a snapshot; editing the Markdown does not automatically rebuild it.

## 1. Start here: the website in plain English

Your website has three connected layers.

- **The public shop:** pages, photographs, buttons, search, bag and wishlist. React draws these in the visitor's browser. GitHub Pages can host this part.
- **The editable files:** text, product catalogue, prices, photos, colours and delivery settings. GitHub stores these instructions. Saving an edit on the publishing branch starts a new website release once GitHub Pages is enabled.
- **The online services:** Lovable Cloud keeps shared stock and runs the order function. Formspree receives contact messages and order requests. GitHub Pages does not replace either service or contain a copy of their live records.

Example: changing a lamp price in `src/data/products.ts` changes what visitors see after publishing. Submitting an order changes the online stock immediately, without a new GitHub release. Deleting an order email in Formspree does not restore stock.

### What is already built

Home and About pages; eight collections; sixteen example products; product galleries; two-product rows on phones and three on large screens in the Home/shop/related-product grids; quick add-to-bag; wishlist; typing search with pictures; sales; quantity limits; checkout requests; online stock; Nigerian-state delivery fees; heavy-item surcharges; contact-for-shipping mode; reference numbers; Formspree contact and order messages; social links; FAQ; editable return wording; fixed Shop Now link on Home and About; search metadata and crawler guidance; a Statcounter placeholder.

### What is not finished

Online payment, verified paid receipts, automatic customer confirmation emails, follow-ups, SMS sending, WhatsApp sending, AI support, a real newsletter subscription service, legal-policy pages, customer accounts, cross-device bags/wishlists, an owner admin dashboard, and a permanent order-history table in the website's backend are not implemented.

The present order confirmation means **an order request was accepted and sent to Formspree**, not that money was received. Prices currently display dollars (`$`); the website does not convert currency. Shipping values and catalogue items are samples, not verified real rates or inventory.

## 2. GitHub: find, open, edit and save

### Open the right repository

1. In Lovable, open **Project settings → Git** and check whether this project is connected to GitHub. The connection is controlled there, not by a website button.
2. Open the connected repository in GitHub. The **Code** tab is its file cabinet. The branch selector shows which version you are viewing.
3. Find `docs` and open this handbook. GitHub normally renders Markdown as a readable document; use the PDF for a portable copy.
4. Check the publishing workflow: `.github/workflows/deploy.yml` currently listens to `main`. If your connected branch is different, edits there will not publish until merged into `main` or the workflow is deliberately adjusted.
5. GitHub **Code → Download ZIP** downloads source files, not live stock, Formspree messages or service secrets.

The expected public address is `https://jelilat25.github.io`. A repository named `jelilat25.github.io` serves that root address. Another repository normally serves `https://jelilat25.github.io/repository-name/`. Verify your actual repository name before relying on the address written in the settings; this guide does not verify your GitHub connection or deployment status.

### Make one simple edit

1. Open `src`, then `content`, then `siteContent.ts`.
2. Click the pencil/Edit control. If GitHub says you cannot edit, sign in with an account that has write access.
3. Use Find to locate a distinctive word, such as `tagline:`.
4. Replace only its text, keeping quotes and punctuation.
5. Choose **Commit changes**, write a clear description, and save to the intended branch.
6. If you saved to `main` and Pages is enabled, check **Actions → Deploy to GitHub Pages**. Wait for the whole workflow, including deploy, to succeed.
7. Open the published page, reload, and check the result on a phone and computer.

**Important:** with Pages enabled, saving to `main` is not a private draft; it can publish automatically. For a larger change, create a branch, edit there, open a pull request, review it, then merge when ready. A branch preview is not automatically created by this workflow.

### Work on several files together

Press `.` on the repository page to open GitHub's browser editor, or use **Code → Open with github.dev** where available. Its file tree makes multi-file changes easier. It edits source, but does not run the complete shop or deploy Lovable Cloud functions for you.

For local testing, install Git and a current supported Node.js version, clone the repository to your computer, then run `npm install`, `npm run dev`, and `npm test`. Node 20 is what the current GitHub workflow uses. On your own computer you can also run `npm run build` before publishing. Never upload `node_modules` or `dist` as source edits.

## 3. The five files you will use most

- **`src/content/siteContent.ts`:** brand, Home/About content and photos, FAQ, contact form labels, Formspree destination, menu/footer, social links and floating Shop Now settings.
- **`src/data/products.ts`:** collections, products, prices, product pictures, descriptions, materials, dimensions, starting stock, sales and heavy-item delivery extras.
- **`src/data/shipping.ts`:** delivery fee by Nigerian state, free-delivery threshold, contact-for-all-shipping switch and shipping contact message.
- **`src/index.css`:** global colour values, font names and shared visual styles.
- **`index.html`:** initial browser title, descriptions and link-preview metadata. Page-specific values are then set by `src/components/Seo.tsx`.

**Not a sixth editing file:** live stock is in `public.product_stock` in Lovable Cloud. The word `public` here means the table's database area, not the repository's `public/` photo folder.

### Learn the punctuation once

```ts
name: "Jelilat Decor",
price: 485,
show: true,
images: ["/images/lamp-front.jpg", "/images/lamp-side.jpg"],
```

Text is inside quotes. Numbers have no quotes, currency signs or thousands commas. `true` and `false` have no quotes. Square brackets hold lists. Curly brackets hold one grouped item. A comma separates entries. Comments beginning `//` or wrapped in `/* ... */` explain the code and are not displayed on the website.

Do not type Word's curly quotation marks into code delimiters. Use straight `"` quotes. If your text includes a double quote, escape it (`\"`) or rephrase it. An apostrophe is fine inside double quotes: `"We're happy to help."`.

Changing text is usually low risk. Removing an imported file is high risk: the shop may fail to load because another file still expects it. Hide an optional section before deleting its code.

## 4. Every customer page: what it is and what editing changes

### Home — `/` — `src/pages/Index.tsx`

Visitors see the large opening photo/text, search above the featured collection, a compact highlighted collection, Latest Products, collection photographs, a short story section and a Follow Us photo strip. Header/footer surround the page. A round Shop Now link stays at bottom-left.

Edit `homeContent` in `siteContent.ts` first. Change `hero.image`, the title lines, supporting text and button text/link. `latestProducts.howMany` sets how many entries are displayed, but they come from the **first entries in the products array**, not automatically the most recent date. Reorder that array if you want a different first selection.

The collection-photo layout currently reads six fixed positions. Keep at least six collections while using it; simply deleting enough collections can crash the Home page. The featured selection uses `collectionId`; if no match is found it falls back to the first collection. The search section has no content-file `show` switch; hiding or moving it requires editing the marked section in `Index.tsx`.

Deleting this page without changing `App.tsx` breaks its import. Removing its route changes what visitors see at the website root.

### Shop & collections — `/products` — `src/pages/Products.tsx`

Visitors see a banner, collection filters, sorting, search suggestions and product tiles with hearts and quick-add buttons. A collection is not a separate page file: `/products?collection=furniture` is the shop showing one group. Sort choices are Featured, Newest, Price low/high and Alphabetical.

Edit collections/products in `products.ts`. Shop banner defaults, sorting labels and assistance wording are still in `Products.tsx`; they are **not all in the central content file**. Search currently searches the entire catalogue, even when a collection filter is selected; it shows a dropdown and opens a product, rather than filtering the large grid. The search box is absent in the empty-collection state.

Price sorting currently uses original `price`, not discounted price. Newest puts `new: true` products first; there are no creation dates. Changing these behaviours requires code and testing, not just renaming labels.

### Product detail — `/product/product-slug` — `src/pages/ProductDetail.tsx`

Visitors see the product's large photograph, thumbnails, description, price, materials, optional dimensions, quantity selector, wishlist and Add to Bag actions, return wording and related products.

Most content comes from `products.ts`. Related products are the first other products in the same collection, up to the helper's limit, not AI recommendations. The return note is `brand.returnsNote`. Product-page headings and some notices remain in `ProductDetail.tsx`.

Changing a product's `slug` changes its web address and breaks old shared/bookmarked links unless you add a redirect. Changing its `id` is more serious: it disconnects existing bags/wishlists and the live stock row. Keep identifiers stable.

### About & FAQ — `/about` — `src/pages/About.tsx`

Visitors see a story photograph, philosophy, two story/photo blocks, quote banner, editable FAQ accordion, image strip and Get in Touch link to the contact form. Shop Now stays fixed here too.

Edit `aboutContent`. The FAQ is at `/about#faq`; it is not a standalone FAQ page. The two story blocks are accessed directly as `storyBlocks[0]` and `[1]`: keep both until the page is changed to support a flexible list. Adding a third story entry alone will not render it.

### Contact & Support — `/contact` — `src/pages/Contact.tsx`

Visitors see name, email, phone and message fields; a send button; shipping/returns instructions; contact details; opening hours; social links. `/contact#contact-form` jumps to the form and `/contact#shipping-returns` to the instructions.

Edit `contactContent`, `brand` and `socialLinks`. Name/email/message are required; phone may be blank. Validation limits are name 100 characters, email 255, phone 30 and message 2,000; phone accepts digits, spaces, plus, brackets and dashes. These validation rules are in `Contact.tsx`, not in the label settings.

Contact submission sends directly to Formspree. Success means Formspree accepted it; it is not proof of delivery to the recipient's email inbox. A failed send shows an error. There is no stored contact-history screen on the site.

### Shopping Bag — `/cart` — `src/pages/Cart.tsx`

Visitors see saved items, quantity controls, remove actions and line totals. For two discounted lamps, `$236 × 2 = $472`. Shipping is worked out at checkout, not added as a guessed fee in the bag. Missing/sold-out items stay visible with Not available and do not count in the subtotal.

The bag is saved in that browser under the historical storage name `maison-cart`. This is not visible branding and does not mean Maison still appears to customers. Renaming the storage key can discard existing saved bags. No account synchronises bags across devices. The badge counts stored quantities; it is not a stock reservation.

### Wishlist — `/wishlist` — `src/pages/Wishlist.tsx`

Visitors see their saved products, remove controls and Add to Bag. It is separate from the bag; saving a heart does not place an order. It is stored locally under `wishlist-storage` and does not follow the visitor to another phone.

If a saved product disappears from the catalogue, the saved copy supplies its old image/name and it is marked unavailable. Wishlist availability and current prices use today's catalogue/stock when possible. Clearing browser storage removes the visitor's saved list.

### Checkout — `/checkout` — `src/pages/Checkout.tsx`

Visitors fill first/last name, email, phone, address, city, postal code, country, Nigerian state and notes. They see item prices, shipping and total, plus an online-payment-coming-soon notice. Submission runs the online order function and, on success, shows a reference number and clears the bag.

This is an **order request**, not payment. The confirmation is page state; a reload does not open a permanent order-history record. Form labels/confirmation notices mostly remain in this page file. Shipping settings and Formspree destination are elsewhere.

### Missing pages — `*` — `src/pages/NotFound.tsx`

Unknown addresses display Page Not Found, Return Home and Browse Products. Invalid product slugs instead show Product Not Found within the product page. Keep the catch-all route last in `App.tsx`. Deleting it does not repair broken links; it removes the helpful fallback.

## 5. Edit words, photographs and branding

### Change the store name and main message

1. Open `siteContent.ts`, find `brand`, and change `name` and `tagline`.
2. Change Home/About copy where appropriate.
3. Update `index.html` title/description/author and matching social metadata.
4. Review `Seo.tsx` for hardcoded descriptions that still mention the previous name.
5. Review `public/llms.txt` so the AI-readable guide agrees.
6. Publish and check the header, footer, tab title and shared-link metadata.

The central brand is reused widely, but not every old phrase elsewhere is automatic. Use GitHub search to find an exact visible phrase before assuming its location.

### Replace a picture

1. Prepare a real product photo you own or have permission to use. Prefer a clear, reasonably compressed JPG/WebP/PNG; avoid giant camera originals.
2. In GitHub create `public/images` if needed and use **Add file → Upload files** to upload `lamp-front.jpg`.
3. Set the product's first image to `"/images/lamp-front.jpg"`. Put additional angles later in `images`.
4. For Home/About, change the relevant `image` or image-list entry in `siteContent.ts`.
5. Update `imageAlt` wherever that field exists to describe the actual picture.
6. Publish, then check both the tile and full product page.

This simple root path works for the intended root-domain repository. On a repository-subfolder deployment, many current image fields are used directly and a leading `/images/...` points to the domain root. A developer must make image paths base-aware or use a correct public absolute image address. Test the actual deployed photo URL before declaring a move complete.

Existing sample images use external photo URLs. They depend on that provider remaining available and may not depict your real inventory. The Follow Us image strip is a manually chosen list, not a live Instagram feed. Changing `instagramHandle` does not fetch new Instagram posts.

Deleting a photo that a file still references leaves a broken image. Replacing an image with the same filename may be cached; use a new filename when you need a predictable refresh.

### Change contact details and socials

Edit `brand.email`, `phone`, `address` and `openingHours`. The current address is the placeholder Lagos, Nigeria; replace it with your real public address. Opening hours currently say CET; confirm your actual schedule/time zone before using WAT. Do not invent hours just to remove a placeholder.

Edit each social entry's `url`. Keep its `platform` identifier, which selects the icon. Set a URL to `"to be added"` to hide it. A WhatsApp URL looks like `https://wa.me/2349075860492`: international digits only, no plus or spaces. If the phone changes, change the WhatsApp URL too; it is not automatically recalculated.

Instagram also appears in `brand.instagramUrl` and `instagramHandle` for the photo strip. Keep those consistent with the Instagram `socialLinks` entry. Facebook and YouTube URLs are already present in the current source even though an older roadmap still lists them as pending; check that they are the intended profiles.

## 6. Add, change or remove products and collections

### Change an existing product

1. Open `src/data/products.ts`, find the product by its `name` or `id`.
2. Change `name`, `description`, `longDescription`, `materials`, optional `dimensions`, `images` or numeric `price`.
3. Leave `id` and `slug` alone for an ordinary edit.
4. Use `new: true` to put it in the Newest group; `featured: true` affects Featured sorting.
5. Check its tile, detail page, search suggestion, bag and wishlist after publishing.

An old bag may retain some stored text/photo/link values until removed and re-added. Totals look up current catalogue prices. Always test price changes with a fresh bag as well as an existing bag.

### Add a product: copy a complete object

Copy one entire product block including its surrounding `{ ... },`. Paste it inside the `products` array, not inside the previous product's images. Replace all of its details. Example only:

```ts
{
  id: "reading-chair-green",
  name: "Green Reading Chair",
  slug: "green-reading-chair",
  collection: "furniture",
  price: 400,
  stock: 3,
  description: "A comfortable chair for a reading corner",
  longDescription: "Describe your actual chair and its construction here.",
  materials: "Describe the real upholstery and frame",
  dimensions: "Add your measured dimensions",
  images: ["/images/green-chair-front.jpg"],
  new: true,
  salePercent: 10,
  shippingExtra: 20,
},
```

Identifiers must be unique; `collection` must match an existing collection **id**, not its displayed name. Keep at least one valid image. Example prices use the site's current dollar display; they are not suggested Nigerian selling prices.

For a new product with no online stock row, the order function currently creates one using submitted starting stock on first order. For stronger control, establish real stock through a protected owner stock-management process before public sale; do not treat this browser-supplied starting number as tamper-proof inventory.

### Add or change a collection

In the `collections` array, copy one collection object and set unique `id`/`slug`, readable `name`, `description`, `image` and optional `heroImage`. Update relevant products' `collection` to the id. Filters/menu automatically read the array. Home and footer currently show only the first six collections, even though the catalogue contains eight.

You may rename a displayed collection safely. Changing its `slug` breaks old filter links. Changing its `id` without updating its products disconnects them from the filter. Existing collection ids and slugs are not always identical: New Arrivals uses id `new` and slug `new-arrivals`; the shop converts between them.

### Remove a product or collection safely

For a temporary product sell-out, set its **live stock** to zero through protected owner controls; keep its photo/details. For permanent removal, delete the complete product object, check menus/featured references, and plan an old-address redirect if needed. A missing catalogue product is treated as unavailable in saved bags/wishlists. Deleting its stock row alone is unsafe because starting-stock fallback/first-order creation can make it appear available again.

Before deleting a collection, reassign or remove its products, change any featured collection reference, and keep the six-position Home layout valid. To use fewer than six collections, the layout must first be changed to render only the entries that exist.

## 7. Prices, discounts and exact calculation examples

Prices live in `products.ts`; calculation rules live in `src/lib/shop.ts`; `PriceTag.tsx` displays the current and crossed-out old price.

### Change one price

Change `price: 295,` to `price: 320,`. Do not write `"320"`, `$320`, `320,000` or `₦320` in the numeric field. `320000` means three hundred and twenty thousand units of the selected currency, not 320 with formatting.

### Put one item on sale

Set `salePercent: 20,` on that product. To end its own sale, delete that optional line or use zero. A whole-shop sale may still apply.

### Put the whole shop on sale

At the top of `products.ts`, change `storeSale.percentOff` from `0` to `15`. The **larger** discount wins when a product also has its own sale. Discounts do not stack. There are no coupon codes, automatic start/end dates or sale scheduling.

Concrete examples from the current samples:

- Orb Table Lamp: 295 × (100 − 20) ÷ 100 = **236** per lamp; two lamps = **472**.
- Velvet Dining Chair: 380 × 75 ÷ 100 = **285**; two = **570**. With stock two, requesting five still counts two.
- Jute Floor Cushion: 89 × 90 ÷ 100 = **80.10**.
- If the shop sale is 50%, the lamp becomes **147.50**, not 118; 50% wins over 20% rather than stacking.
- Three hypothetical items at 89.99 total **269.97**. The helper rounds money to cents.
- Sold-out Rattan Accent Chair adds **zero** to the payable item subtotal.

Keep discounts between 0 and 100. The helper clamps to that range, but 100 means free and should not be entered accidentally. Negative prices, fractional stock and negative shipping fees are not safe business settings; do not rely on every field having an admin validation screen.

### Change currency: more than changing a symbol

Current `money()` in `shop.ts` prefixes `$`. To adopt NGN, choose actual naira prices, shipping amounts and free-shipping threshold together; replace money formatting centrally, then search for remaining hardcoded `$` labels and comments. Update structured payment amounts/currency when payments are added. Changing `$` to `₦` does **not** convert 295 dollars into its naira equivalent. A currency change is a multi-file feature change and needs new concrete calculation tests.

## 8. Shipping: set real delivery fees

Open `src/data/shipping.ts`. These are code-file settings, not online admin fields. They change after publishing. The current sample state fees include Lagos 10, Ogun 15 and Kano 35. Replace them with your rider's actual fees in the same currency as product prices.

### Change a state price

Find `"Lagos": 10` and replace only the number, such as `"Lagos": 15`. Keep the state spelling because checkout uses these names as its options. All 36 Nigerian states plus FCT Abuja are listed.

### Ask the customer about shipping instead

- For every order: set `contactForAllShipping: true`.
- For one state: set that state's value to `"contact"`, including quotes.
- For an order outside Nigeria: contact-for-shipping already applies automatically.

Contact mode adds **no shipping charge** to the total and displays `shippingSettings.contactMessage`. It does not promise free delivery. It also overrides heavy-item extras. Explain the eventual fee to the customer before asking them to pay it.

### Free shipping threshold

`freeShippingOver: 500` actually means **500 or more**, using the discounted item subtotal. Zero disables free shipping. It waives the state/base fee only, not a heavy-item extra. The bag's short “over” wording is less precise than the underlying inclusive rule; keep public wording aligned if you change it.

### Heavy or large items

Add `shippingExtra: 40,` to a product in `products.ts`. That is an extra per piece, not one fee per order.

Examples, using current settings:

- One Bud Vase 85 to Lagos: 85 + 10 = **95**.
- Two Orb Lamps: subtotal 472, Lagos fee 10, total **482**.
- Lamp pair 472 + table 2,850 + chair pair 570: subtotal **3,892**; base delivery is free, table extra is 40, total **3,932**.
- Two tables with `shippingExtra: 40`: extra **80**, even when the base fee is free.
- Ghana or all-shipping-contact mode: payable displayed item subtotal is unchanged; delivery is still to be agreed.

If you want individually quoted shipping for just one product, that switch is not currently built: per-state/all-order contact modes and per-product extras exist. Add a new rule and its tests rather than assuming an unsupported field will work.

## 9. Stock: understand the live count before editing

### What happens today

1. Adding to a bag or wishlist takes no stock and reserves nothing.
2. Pages read `public.product_stock` through `liveStock.ts`. If a count is missing/unreachable they use the catalogue `stock:` fallback.
3. Reads occur at page load, returning to a visible tab and after an order response. This is not continuous live streaming to every open screen.
4. Checkout sends item ids/quantities to `place-order`.
5. The database operation checks and deducts all submitted items together. If any submitted item has insufficient stock, the transaction fails and its deductions are undone.
6. The function sends the details to Formspree. A send failure attempts to put those quantities back.
7. On a successful Formspree response, the customer sees the reference and the stock stays reduced.

The current stock event is a successful **order request**, not verified payment. A customer who never pays can still reduce stock by submitting a request. This must be redesigned when payment becomes the confirmation event.

### Where the numbers live

The table has `product_id`, `stock` and `updated_at`. `product_id` must match the product's stable id. `stock: 4` in a catalogue object is only a starting/fallback count; changing it does not overwrite an existing online count.

Use Lovable's **View Backend** database area to inspect the table. Only an authorised owner should manage counts. There is no stock-admin page in this shop. If your available Cloud controls permit a protected owner correction, verify that exact product row and new count; otherwise you need a separately implemented protected stock-management tool or authorised backend maintenance. GitHub's file editor cannot update the live row for you.

Never enable public insert/update permissions or add browser-side stock writes to make this easier. Current automatic stock writes belong only to the order function. Maintain an owner restock/correction record outside public files until a protected admin workflow exists.

### What deleting or resetting does

Deleting a Formspree message does not cancel an order or return inventory. Editing an old migration does not change the current table. Deleting a row can re-enable its starting fallback. Deleting the table/function breaks automatic orders. A test order is real inventory activity: restore stock through authorised maintenance only after checking whether fulfilment actually occurred.

### Current limitations to resolve before high-volume or paid sales

There is no permanent backend order ledger, enforced unique order-reference constraint, request idempotency token, owner cancellation/refund tool or implemented anti-spam rate limiter. A reference such as `JD-261211-ABC234` uses a UTC date and six random characters; a collision is unlikely but not prevented by a database uniqueness rule.

The function accepts prices/totals/item text and a syntactically valid Formspree destination from the request, rather than independently recalculating them from a trusted online catalogue or fixing the destination on the server. First-order stock for a new id is also request-supplied. Existing stock deductions are protected by the database operation, but these other inputs are not fully tamper-proof. Do not treat the current request function as a secure paid-commerce authority.

The stock/database and Formspree send are separate operations. Rollback is attempted on a failed email, but its result is not checked; a process crash or lost response can require reconciliation. Retrying an ambiguous request may duplicate it. Before retrying, inspect Formspree and the affected stock.

One further detail: checkout removes lines already known to be unavailable and caps quantities to its current count before submission. The all-or-none database guarantee applies to the **submitted** lines, not necessarily every originally saved bag line. If you require explicit customer reconfirmation for any adjusted original bag, implement it before payment.

## 10. Forms, order references and confirmations

### Change where messages arrive

In `siteContent.ts`, change `contactContent.formspreeUrl`. The current form URL is `https://formspree.io/f/mnpvjkpb`. Both contact messages and order requests use it. Your `brand.email` is a displayed/contact-link email; changing it does not change Formspree's recipient configuration.

To change the actual inbox, sign in to Formspree and configure the form's recipient/notification settings there. Complete any verification Formspree requests. A browser-visible form URL is expected; private service keys must never be put in the public repository.

### What Formspree receives

Contact: name, email, phone and message. Order: generated reference, name, email, phone, address, city, state, postal code, country, notes, line descriptions including quantity/unit price/line total, subtotal, shipping and total. Outside Nigeria, the total text says shipping is still to be confirmed. The reference identifies an order request, not a permanent customer account.

### Edit form wording or add a field

Contact labels and send/success/error messages are in `contactContent.form`. Most checkout labels and confirmation wording remain in `Checkout.tsx`.

To add a contact field, a developer must add its initial state, validation schema, displayed input and submitted payload, then verify Formspree receives it. Changing just a label does not create a new field. For checkout, also add its payload property and permit it in the order function's `textFields` list, which otherwise ignores unknown fields.

### Test without confusing real orders

Use clearly labelled TEST messages and an inbox you control. Check required-field warnings, invalid email, success and a network failure. For an order, note the stock before/after, exact quantity and reference; confirm the Formspree record, then reconcile any test stock. Do not use another person's phone/email. Public docs and GitHub must not contain real customer addresses or order records.

There is no customer email confirmation configured by this code. Formspree may provide account-specific auto-response features, but this guide has not inspected your account settings and does not claim they are enabled.

## 11. Sections, sizes, menus, footer and FAQ

### Hide an optional section

Find the relevant Home/About block and change `show: true` to `show: false`. Example: `homeContent.instagram.show` hides the Follow Us photo section; social icons in the footer/contact remain. `floatingShopContent.show: false` hides the round Shop Now link on both Home and About.

Do not delete the content object while the page still reads it. A `show` switch changes visibility, not public-source privacy: hidden text/images can still be present in the downloaded website code. Never store confidential material in a hidden section.

### Reorder or resize sections

Home/About content objects do not decide display order by their order in the settings file. Move the corresponding complete rendered section in `Index.tsx` or `About.tsx`, keeping its tags and condition together. The home search has its own marked section above Featured Collection.

To change the compact featured collection, find its `aspect-[4/3] max-h-80` photo and `py-8 md:py-12` section spacing in `Index.tsx`. Changing photo shape affects cropping; changing height/spacing affects the space the whole section occupies. Edit one value at a time and test your actual phone width.

The product grids in Home, Shop and related products use `grid-cols-2 lg:grid-cols-3`. That means two columns below the large breakpoint, three from approximately 1,024 CSS pixels up. A 769-pixel view is still two. Wishlist has its own layout; do not assume every collection/photo grid uses the product-grid rule.

Keep the floating shop link outside the animated main through `Layout.tsx`. Moving it into animated page content can make it stop anchoring to the viewport while scrolling. Its destination/label are in `floatingShopContent`; its size and left/bottom position are in `FloatingShopButton.tsx`.

### Change a navigation link

Edit `headerContent.links`, `mobileExtraLinks`, `footerContent.exploreLinks` or `supportLinks`. A `label` is what visitors read; `to` is where it goes. Internal pages use `/products`, `/about` and `/contact`; a section link adds `#contact-form` or `#faq`.

Deleting a menu link does not delete its page. Adding a menu link does not create a page. For a new page, create it, register its route in `App.tsx`, add its public metadata handling in `Seo.tsx`, and add it to the sitemap list in `vite.config.ts` if public. Keep private pages out of the sitemap.

### FAQ and return-policy consistency

Edit `aboutContent.faq.items` to add, remove or revise complete `{ question, answer }` entries. `faq.show: false` hides the accordion but leaves the footer link pointing to a now-missing section unless you change that too.

The present rule is: request a return within three days of delivery; goods must still be as delivered; contact-form enquiries should get a reply in less than 24 hours. This is website wording, not an automated eligibility checker or reply timer.

If the policy changes, update `brand.returnsNote`, the FAQ return answer and `contactContent.shippingReturns.points` together. Review laws and your actual fulfilment process; do not assume changing a sentence implements refunds.

### Footer items that are placeholders

Stay Connected currently has an email input and arrow inside an ordinary form, but no subscription action or save handler. It can submit/reload without subscribing anyone. Do not advertise it as a working mailing list. Legal links currently use `href: "#"`; they do not open genuine Privacy, Terms or Cookie pages. Create those pages and wire the links before collecting marketing subscribers or taking payments.

## 12. Colours, typography and visible styling

Open `src/index.css` and read its instruction block. Colours are semantic variables with HSL numbers, not normal six-digit hex values.

```css
--primary: 18 45% 45%;
--background: 40 33% 97%;
--foreground: 30 10% 15%;
```

`--primary` controls many buttons/accents; `--background` is the page surface; `--foreground` controls text and the footer background. Other roles include borders, muted text, linen bands, card surfaces and destructive/error colours. Change one role, not every occurrence of a colour word in page files. Keep text/background contrast readable.

Example: changing primary to `200 60% 40%` makes the accent blue. That is a demonstration, not a new brand instruction. The PDF uses your existing restrained terracotta/neutral cues; this documentation does not change the website's palette.

The `.dark` section supplies a second colour set. The shop does not currently expose a customer dark-mode switch. If you introduce one, both colour sets need checking.

Fonts use `--font-serif` for headings and `--font-sans` for text; current names are Cormorant Garamond and Inter. Changing the name does not download a new font. The source currently has a remote CSS font import; for future changes, load external fonts through a `<link>` in the document head, then update the variables. Do not introduce more remote CSS imports or remove the existing load without replacing it.

`tailwind.config.ts` connects colour names and font families to these variables and defines responsive/animation utilities. Page `className` values control size, spacing, rows and shape. Shared controls are in `components/ui`; changing the shared Button can affect many pages at once. Check small and large screens after a visual change.

## 13. Search, Google/AI access, address and visitor tracking

### Change the public site address

Edit `brand.siteUrl` in `siteContent.ts` when you change domain, GitHub username or deployment location. Keep `https://` and no trailing slash. Do not copy the preview address into this setting.

The intended root-domain setup is straightforward. A subfolder move needs extra verification: `Seo.tsx` adds Vite's base to `brand.siteUrl`, while sitemap generation uses `brand.siteUrl` directly. Including the subfolder in both can double it in canonical links; omitting it can leave sitemap URLs wrong. The current one-source arrangement therefore needs a small base-handling correction before such a move. The `SITE_URL` GitHub variable overrides build-time discovery only, not the runtime `brand.siteUrl`; avoid using it as a substitute for a full address change.

### How discovery works

`Seo.tsx` sets per-page title, description, canonical link and structured data after React loads. Home, shop, About, Contact and valid products are public/indexable. Bag, wishlist, checkout and missing pages are noindex. Noindex is not security: these pages remain accessible.

`vite.config.ts` builds `sitemap.xml` from public routes/products and appends its location to the built `robots.txt`. You do not edit a source `sitemap.xml` because it is generated. `public/robots.txt` permits crawling, including named AI crawlers. `public/llms.txt` is a readable overview for AI tools; it is manually written and should be updated when content/rules change.

These files permit discovery; they cannot force every search engine/AI to crawl, rank or recommend the shop. Some crawlers do not execute JavaScript, so they may see only the initial HTML rather than full product content. GitHub Pages' copied `404.html` allows an inner route to render, but direct inner-route requests may still return HTTP 404. Test response status as well as the visible page before assuming perfect indexing. Pre-rendered/static product HTML with true successful responses is a future improvement, not already built.

After publishing, verify `/robots.txt`, `/sitemap.xml` and `/llms.txt` at the real public address. In Google Search Console, verify ownership using a supported method, submit the sitemap, inspect key pages, and wait for Google to crawl. No ranking/date can be guaranteed.

### Search behaviour and editing

`ProductSearch.tsx` is the displayed box/dropdown. `productSearch.ts` scores names, collection names, descriptions and materials, with partial matches and limited typo tolerance. It returns up to eight suggestions. This is keyword matching, not an AI assistant or comprehensive semantic search. An adjacent-letter swap can still miss because it may count as two changes.

To make a chair easier to find, use clear accurate name/description/materials; do not add misleading keyword spam. Changing the result limit, ranking or adding synonyms requires modifying the helper and tests. Clicking a suggestion opens its detail page; Enter opens the first result; Escape closes the dropdown.

### Statcounter

In `src/lib/visitorTracking.ts`, replace `project: "to be added"` and `security: "to be added"` with the exact installation values from your Statcounter project. These are browser installation identifiers, not a private account password. Do not use made-up examples as your real settings.

Both must be filled before the script loads. `invisible: 1` hides the counter badge. Tracking runs on pathname navigation, not each collection filter change. Configure consent/privacy disclosures as appropriate before enabling tracking; no consent banner or legal policy page is implemented. To turn it off, restore both placeholders and republish.

## 14. Publish, recover and separate files from online changes

### First GitHub Pages publication

1. Confirm the repository/branch and expected address. For the requested root address, use the appropriate user-site repository name.
2. Ensure source includes `.github/workflows/deploy.yml`.
3. In GitHub repository **Settings → Pages**, select **GitHub Actions** as source. Repository visibility/plan rules may affect Pages availability; check GitHub's current requirements.
4. Open **Actions**, run Deploy to GitHub Pages manually if offered, or commit a source change to `main`.
5. Open the completed deployment's page URL. Do not assume the source repository's URL is the website URL.
6. Verify Home, Shop, a product, Contact, bag/wishlist and a direct inner-page refresh.
7. Check photos, search files and a clearly labelled test contact/order.

### Cloud connection on GitHub Pages

The source imports managed connection files that expect Vite's public backend connection variables. The current workflow sets only `BASE_PATH` and optional `SITE_URL`. If the committed environment file/public connection values are missing in your exported repository, the GitHub build/site can fail or stock/orders can be disconnected.

Only the backend public project address/publishable browser key belong in a frontend build. Never put a service-role key, database password, payment secret or private email/AI key in `VITE_*` variables: Vite bundles them into downloadable browser code. Managed connection files and `.env` should not be casually edited. If moving host, deliberately configure public connection values in that host's build environment and keep private credentials in the backend's secret controls.

This guide lists filenames but intentionally contains no private credentials or internal backend addresses. GitHub source does not include the backend's live data or private secret store.

### Saving is not always deploying

A frontend edit on `main` publishes through GitHub Actions. A stock correction affects live inventory without publishing. Editing a Cloud function in GitHub **does not deploy it on Lovable Cloud**, and editing migration files does not apply them to the database. Deploy/apply online changes through supported Cloud tooling with an authorised maintainer. The Pages workflow builds only the frontend.

Do not delete Lovable Cloud just because the frontend is on GitHub Pages. Removing it destroys the online functionality and may permanently delete its data/backups/functions. You would need a planned backend migration with exported data, secure credentials and replacement order logic first.

### Recover a bad edit

1. Note the failing Actions message or broken page and your last changed file.
2. Open that file's GitHub History, find the last working version and compare it.
3. Restore the known-good content in a **new commit** (or revert the specific change through an appropriate Git workflow).
4. Let the Pages workflow finish and retest.
5. Reconcile Cloud data separately if an order or live-stock change occurred. Restoring source does not undo those records.

Keep versioned source backups, private stock exports and private Formspree exports. Do not commit customer data to a public repository. GitHub repository history can retain material even after a file is deleted.

## 15. Future payments: what must be added, in what order

**Status: planning only; no payment provider is connected by this handbook.** The shop sells physical decor, so a future Shopify integration is a natural inventory/shipping/checkout path to evaluate. Confirm Nigerian seller eligibility, settlement currency, local payment methods, account verification and current provider terms before choosing. This guide has not run a provider eligibility check or promised any processor is available to your business.

### Implementation checklist for a qualified maintainer

1. Decide whether to move catalogue/inventory/orders to Shopify or retain the current Cloud shop with a compatible payment integration. Do not leave two systems independently deducting the same stock.
2. Confirm real prices/currency, taxes, shipping/returns and legal policies. Physical goods require shipping/fulfilment; digital-product payment eligibility does not apply automatically.
3. Enable the chosen service with explicit owner approval. Start in test mode without real money; complete account claim/verification before live payments.
4. Create a trusted server-side catalogue/price calculation and permanent order record with a unique id and status.
5. Create checkout/payment sessions from that trusted record. Never trust the browser's total or take card details in a homemade contact form.
6. Verify signed payment webhooks; compare paid amount/currency/order id. A browser return-to-success link is not proof of payment.
7. Use idempotency and a unique provider-event/order constraint so retries cannot charge or deduct twice.
8. Decide inventory timing: a paid-event deduction or a short protected reservation with expiry. Ensure the last item cannot be sold twice while payment is in progress.
9. Replace, do not duplicate, the current request-time deduction. Preserve request mode only if its separate business rules are clearly labelled.
10. Handle cancelled sessions, failed payments, partial/complete refunds, restocking and shipping fees still awaiting a quote. Do not request a “full payment” for an unknown final delivery fee without a disclosed policy.
11. Send receipts/owner notifications only from verified order/payment events; a notification failure must not erase a successfully paid order.
12. Test real provider test flows: success, decline, abandoned checkout, duplicate webhook, wrong amount, simultaneous last-item purchase and refund. Only then switch deliberately to live.

Current files a maintainer will revisit: `Checkout.tsx`, `shop.ts`, `shipping.ts`, `products.ts`, `place-order/index.ts`, online migrations, and the future provider-specific functions. New files described here do not exist yet. Payment secrets stay server-side; provider setup is not completed by pasting a button into a page.

Example future flow: customer confirms an order for one chair → server calculates its trusted price and delivery → provider hosts payment → signed paid event updates the saved order and inventory once → customer receives a receipt. A second copy of that event must do nothing extra.

## 16. Future confirmation emails, follow-ups and newsletter

**Status: owner Formspree notifications already exist; automatic customer messages from this app do not.** Decide which messages you mean before adding them.

### Confirmation and service messages

Examples: “We received order JD-...; payment is still pending,” a verified paid receipt, a dispatch update, or a response to a contact enquiry. Each should be triggered by a real action/event for that recipient, not every page visit.

For Lovable app emails: keep Cloud enabled, configure a verified sending domain, use the supported email-template scaffold, create a fixed brand-matching template, and send it from the feature's server-side function. No general email-sending endpoint should let any anonymous visitor choose arbitrary recipients/templates. Confirm email-domain requirements before making DNS changes; the GitHub subdomain is not a domain you control for mail DNS.

Use a durable order/submission id to prevent duplicate sends. Keep sending outcome separate from payment/order outcome. Review delivery failures, bounces and suppression; do not force a blocked recipient to receive messages through another route. Templates should state the true status: request received is not paid.

The supported app-email system manages delivery/retries and unsubscribe behaviour. Use its scheduled-send capability for an appropriate event-specific later message instead of hand-building an email queue. Cancelling the underlying event must cancel a held message where applicable. No such templates or scheduling are installed in the current repository.

### Marketing follow-ups and Stay Connected

A sale announcement, promotional follow-up, newsletter or re-engagement campaign belongs in a dedicated marketing email service, **not** Lovable's app-email service. Collect clear subscription consent, use the provider's subscription/verification and unsubscribe flow, and keep that separate from permission to contact a buyer about their order.

To make Stay Connected real, connect the footer form to the selected marketing service through a safe feature-specific handler, add validation/loading/success/error states, and confirm a test subscriber appears in that service. Merely changing the placeholder or adding `required` does not save subscribers.

### Example template wording

Request: “Hello [name], we received your order request [reference]. Items: [verified list]. Payment has not yet been received. We will contact you about delivery/payment.”

Paid: “Hello [name], payment for [reference] was received. Amount: [verified paid amount/currency]. Delivery: [agreed details].”

These are editable examples, not promises of a current automatic email. Avoid exposing addresses or order details in public links or a public GitHub file.

## 17. Future SMS and WhatsApp: links versus sending

The existing WhatsApp icon opens a chat with your public number. The visitor chooses whether to send a message. That is already different from SMS/WhatsApp automation and does not require an automated messaging provider.

### Add an order-help redirect later

A maintainer can add a WhatsApp link to the confirmation screen with a URL-encoded draft such as “Hello, I have a question about order [reference].” Use the actual returned reference, keep the phone in international digits, and avoid placing full addresses/payment details in the URL. The user still presses Send in WhatsApp.

An SMS link can open a device's messaging app, but behaviour varies by device/browser. A `tel:` link opens calling, not SMS. Test real phones rather than assuming desktop behaviour proves it works.

### Add automatic sending later

Choose a legitimate provider with Nigerian destination coverage and appropriate sender/business verification. For WhatsApp automation, use the official business messaging platform/provider, approved templates where required and opt-in rules; do not automate a personal WhatsApp account by scraping.

Keep API credentials in Cloud secrets or a supported secure connector. Trigger messages from a verified order event, rate-limit public triggers, store a deduplication key, and record provider acceptance/failure safely. Obtain the appropriate consent, explain costs, handle failed delivery, and provide human support. Phone collected at checkout is not blanket permission for marketing messages.

Testing should cover correct international formatting, unavailable app, invalid number, duplicate events, opt-out and provider failure. None of these automatic-sending controls currently exist.

## 18. Future AI-customised support

**Status: not installed.** The current keyword search is not AI. The existing FAQ/contact form is a useful foundation, but allowing AI crawlers does not add a chatbot to your shop.

### Build a useful support experience

1. Decide scope: product questions, delivery/returns explanations and help contacting you. Set a clear human-handoff route to Contact & Support.
2. Maintain approved facts: real catalogue, materials, prices, current stock, shipping settings, FAQ and returns policy. Replace sample claims first.
3. Add a chat interface to this website and a dedicated Cloud function that it calls. Do not publish a generic public model proxy that anybody can use to spend your AI budget.
4. Use Lovable AI through the supported `@lovable.dev/ai-gateway` SDK with workspace-available models; select/check the available model at implementation time rather than copying a model name from an old document.
5. Keep prompts/private credentials and provider calls on the server. Apply input limits, rate limits, spending controls and safe error/loading states.
6. Retrieve relevant approved facts and read live stock when answering availability. The AI should say when it does not know, not invent fees or delivery dates.
7. Do not let the chat deduct stock, take payment, promise a refund or change an order just because a visitor asks. Any action requires the same protected business process and confirmed permission.
8. For personalised order support, add secure customer verification before exposing a saved order. A reference number alone must not reveal someone's address/phone.
9. Disclose AI assistance and any necessary data handling. Avoid sending card details, unrelated customer data or secrets to the model.
10. Test accurate answers, stale stock, quoted shipping, refusal to reveal another customer's order, misleading instructions pasted into chat, and human handoff.

Example good answer: “Delivery to your state uses the fee shown at checkout. If the site says shipping is to be confirmed, please send the Contact & Support form for a quote.” A bad answer is “All deliveries are free and all returns are accepted for 30 days,” which contradicts your settings.

New chat files, approved knowledge handling and server functions would be added later. Adding a chat icon alone does not implement this.

## 19. Add any other feature without starting over

Use this repeatable brief for yourself or any maintainer:

- **Visitor goal:** what should the person be able to do?
- **Owner control:** what should you be able to edit later, and where?
- **Data:** what must be saved online versus only in that visitor's browser?
- **Rules:** who can view/change it, when it happens, and what money/stock it affects?
- **Services:** does it need payment, email, messaging, AI or another provider?
- **Failure state:** what happens offline, with a duplicate submit or unavailable item?
- **Acceptance examples:** concrete inputs and expected outputs, not just “works well.”

Example: “Add a protected shipping editor. Only I can edit state fees and the contact-for-all switch; visitors can read active settings. Saving a Lagos fee of 15 must produce total 100 for an 85 vase, with no sale. Keep an audit record and do not allow public edits.” This is a future admin feature, not a control already present.

For a new public page, create its `.tsx` file, add the route above the catch-all in `App.tsx`, link it in central menu/footer settings, update `Seo.tsx` and sitemap handling, and test direct navigation plus a refresh. For a data feature, design protected Cloud tables/functions first and apply their changes through supported tooling; uploading SQL to GitHub is not enough.

Reuse existing controls (`Button`, inputs, accordion, notices) rather than copying inconsistent designs. Keep new owner-editable content in the central content/data files where practical and add clear comments. Do not alter generated connection/types files to work around a new feature.

Some future features can be edited by changing text; payments, AI, automated messages and protected admin tools require implementation and service setup. This handbook helps you maintain and give a precise brief independently; it cannot turn an unimplemented service into a working feature by changing one line.

## 20. Test and troubleshoot your changes

### The minimum check after every edit

Open the changed part at phone and desktop sizes. Check that images load, text fits, links go to the intended place and a page refresh works. Use a fresh/private browser window to distinguish cached/saved data from the new version. Make sure the GitHub Actions deployment corresponds to your latest commit.

### Before a catalogue, stock, sale or shipping release

- Search a full name and a partial word; confirm suggestions and destination.
- Quick-add twice; confirm quantity and line total.
- Save to wishlist; open the separate list; remove and move to bag.
- Check stock-zero item, a two-stock quantity cap and an item removed from a saved bag.
- Check no sale, product sale, bigger shop sale, rounding and old-price display.
- Check Lagos, another Nigerian state, threshold equality, heavy extra and outside-Nigeria/contact modes.
- Validate contact required fields and an invalid email.
- Submit a labelled contact message and confirm it arrives in Formspree.
- Submit a labelled order only when ready to reconcile live stock; confirm its reference, record and totals.
- Check footer anchors, social destinations and direct-page refreshes.

### Automated tests already included

`npm test` runs Vitest. Focused tests cover discovery URLs, Statcounter switching, partial-name search, discounted prices, sold-out totals/quantity caps, live-stock precedence, shipping switches and reference format. The example test merely asserts true; it is a template, not proof of functionality.

Tests using injected product lists do not prove your real online stock, Formspree account or GitHub deployment is healthy. Some tests intentionally assert current example values/address; when you deliberately change a business rule, update its concrete test expectation and run the tests again. Passing tests cannot by themselves verify payment or other unimplemented features.

### Common symptom → next check

- **Old words:** latest Actions run, correct branch, correct address and browser cache.
- **Broken photo:** filename/case, upload location, image array and root/subfolder path.
- **Blank page after editing:** unmatched quote/comma/bracket, deleted imported file, missing fixed-position collection/story entries.
- **Price is wrong:** current `price`, product/shop discount and stale saved data; sorting uses base price.
- **Stock edit had no effect:** you changed starting `stock`, not the existing live table.
- **Order says not available:** refresh bag/live stock; another request may have taken it.
- **Failed order with uncertain result:** inspect Formspree/stock before retrying; do not assume failure means nothing happened.
- **Contact accepted but no inbox email:** Formspree recipient verification, notifications, spam folder and quotas.
- **Newsletter did nothing:** it is not connected yet.
- **Payment confirmation absent:** payment is not installed; current screen confirms only a request.
- **Inner page visible but search indexing fails:** check HTTP status and crawler rendering, not only how React looks.
- **GitHub function edit had no effect:** Pages does not deploy Cloud functions/migrations.

## 21. File-by-file GitHub reference

This appendix lists every tracked source/configuration file inspected for this handbook, plus the handbook files. It describes what opening each reveals and what changing/deleting it affects. Generated caches, dependencies and private platform repository metadata are explained separately rather than copied into the guide.

**Reading the risk labels:** OWNER = routine text/settings edits; CODE = behaviour/layout work requiring testing; MANAGED = do not edit by hand; CONFIG = change only when you understand the tool; DOCUMENT = does not run the shop. Deleting any imported code file without removing/replacing its imports can stop the app from loading, even if it currently draws nothing visible.


### A. Repository, publishing and online schema

**`.env` — MANAGED**

Open it to see: Environment configuration for the public browser connection. Do not publish private keys here or reproduce its values in documentation.

If changed/deleted: Removing required public connection configuration can break the build, stock reads and order requests. This is not a backend secret backup.

**`.github/workflows/deploy.yml` — CONFIG**

Open it to see: GitHub Actions instructions: build on main, choose root/repository base, copy index to 404, upload and deploy Pages.

If changed/deleted: Deleting it stops this automatic Pages workflow; frontend code still exists. Changing branch/base/env changes when and where releases run, not Cloud deployment.

**`.gitignore` — CONFIG**

Open it to see: Patterns excluding dependencies, build output, logs and editor files from Git.

If changed/deleted: Changing exclusions can accidentally include bulky/private files or omit source. Deleting does not change visible pages directly.

**`.lovable/north-star/north-star.md` — DOCUMENT**

Open it to see: An internal project direction/design brief used by tooling or collaborators; not customer-facing content.

If changed/deleted: Editing does not change rendered pages. Deletion may remove context for later project work.

**`.lovable/plan.md` — DOCUMENT**

Open it to see: A saved planning document, not a complete statement of current implementation.

If changed/deleted: Editing or deleting changes planning context, not the live shop. Prefer actual source and current handbook for facts.

**`AGENTS.md` — DOCUMENT**

Open it to see: Technical guardrails for maintainers: central content, one site address, publishing base, floating button location and protected stock flow.

If changed/deleted: Deleting does not immediately change pages but removes protections for future edits. Keep these rules when handing work to a new maintainer.

**`README.md` — DOCUMENT**

Open it to see: The repository welcome page with handbook links and a short editing/publishing orientation.

If changed/deleted: Editing changes what repository readers see, not the storefront. Removing makes onboarding harder.

**`bun.lockb` — CONFIG**

Open it to see: Bun binary dependency lockfile, not readable page text.

If changed/deleted: Do not hand-edit. Regenerate through the package manager. Removing loses reproducible Bun dependency versions.

**`components.json` — CONFIG**

Open it to see: Configuration for the shared UI component generator: styles and import aliases.

If changed/deleted: Changing affects future generated controls; deleting usually does not remove controls already copied into source.

**`drizzle.config.ts` — MANAGED**

Open it to see: Database migration-tool configuration pointing to the schema/migration folder and a secure migration environment variable.

If changed/deleted: Do not insert a database password or live connection string. Deleting breaks this migration tooling, not already-applied tables.

**`drizzle/migrations/0000_product_stock.sql` — MANAGED**

Open it to see: SQL history creating product_stock, its read policy, the atomic adjust_stock function, protected execution rights and initial product counts.

If changed/deleted: Do not re-run or edit history to restock. Editing does not update the live database. Dropping the actual table/function would break orders.

**`drizzle/migrations/0001_product_stock_read_only.sql` — MANAGED**

Open it to see: SQL history tightening visitor table permissions so visitors can read stock but cannot write it.

If changed/deleted: Do not loosen it to add an admin shortcut. Editing a past file does not apply changes; weakening live permissions risks inventory tampering.

**`drizzle/migrations/meta/0000_snapshot.json` — MANAGED**

Open it to see: Generated schema snapshot associated with the first migration.

If changed/deleted: Manual edits can corrupt migration tracking. Does not supply product prices or visible content.

**`drizzle/migrations/meta/0001_snapshot.json` — MANAGED**

Open it to see: Generated schema snapshot after the permission migration.

If changed/deleted: Keep with migration history; deleting may disrupt tooling, not automatically undo an applied table.

**`drizzle/migrations/meta/_journal.json` — MANAGED**

Open it to see: Generated ordered migration journal.

If changed/deleted: Changing/deleting can make tooling misinterpret applied history. Never use it as an inventory editor.

**`drizzle/schema.ts` — MANAGED**

Open it to see: An intentionally blank generated schema file in this project.

If changed/deleted: Do not invent tables here to expect them to appear online. Changes need supported migration tooling; deletion can break its configuration.

**`eslint.config.js` — CONFIG**

Open it to see: Lint rules for JavaScript/TypeScript and React code quality.

If changed/deleted: Changing affects checks, not page wording. Removing rules can hide problems rather than fix them.

**`index.html` — OWNER / CONFIG**

Open it to see: The base document, initial title/meta tags, root mounting element and main script.

If changed/deleted: Edit metadata carefully. Removing the root div or module script can make the whole shop blank. Runtime page metadata is handled by Seo.tsx.

**`package-lock.json` — CONFIG**

Open it to see: npm dependency lockfile used by the GitHub workflow installation.

If changed/deleted: Do not hand-edit package versions here. A mismatch with package.json can make npm ci fail; regenerate with the package manager.

**`package.json` — CONFIG**

Open it to see: Dependency names/versions and commands for development, builds, linting and tests.

If changed/deleted: Removing it stops normal installation/builds. Removing a dependency still imported by code breaks the app; adding one alone does not implement a feature.

**`postcss.config.js` — CONFIG**

Open it to see: CSS processing plugins for Tailwind and browser compatibility.

If changed/deleted: Deleting/changing may break styling/builds. This is not where you choose brand colours.

**`roadmap.md` — DOCUMENT**

Open it to see: A task list with completed and open work; older pending entries can be stale.

If changed/deleted: Deleting loses the task list, not functionality. Reconcile it against source instead of treating every old entry as current.

**`supabase/config.toml` — MANAGED**

Open it to see: Generated backend project/function configuration.

If changed/deleted: Do not edit project-level settings, duplicate it or copy internal connection identifiers into public documentation.

**`supabase/functions/_shared/cron-auth.ts` — MANAGED / CODE**

Open it to see: Shared authentication support for backend scheduled calls.

If changed/deleted: Not an installed follow-up-email schedule. Leave it unless a maintained backend job needs a deliberate change; do not reveal its secrets.

**`supabase/functions/place-order/index.ts` — CODE**

Open it to see: Server order validation, grouped stock deduction, Formspree send/rollback and generated reference response.

If changed/deleted: Highest-risk flow; GitHub Pages does not deploy it. Protect catalogues/destinations/idempotency before paid sales. Never expose its server credentials.

**`tailwind.config.ts` — CONFIG**

Open it to see: Shared colour/font mappings, utility scan paths, responsive container settings and animation definitions.

If changed/deleted: Changing can affect every styled page. Use CSS variables for routine colour edits.

**`tsconfig.app.json` — CONFIG**

Open it to see: TypeScript checking configuration for application source.

If changed/deleted: Changing exclusions may hide errors rather than fix them. Keep new app code covered.

**`tsconfig.json` — CONFIG**

Open it to see: Top-level TypeScript project references and shared import configuration.

If changed/deleted: Removing/breaking it disrupts code checks/tooling; not an owner-content file.

**`tsconfig.node.json` — CONFIG**

Open it to see: TypeScript configuration for tooling such as Vite config.

If changed/deleted: Changing affects build-tool checking, not displayed copy.

**`vite.config.ts` — CONFIG**

Open it to see: Dev/build configuration, React tooling, @ import alias, BASE_PATH and generation of sitemap/robots output.

If changed/deleted: Changing base affects deployed links/assets. Add new public paths here; it does not deploy online migrations/functions.

**`vitest.config.ts` — CONFIG**

Open it to see: Test environment, imports and setup configuration.

If changed/deleted: Deleting/changing can stop reliable tests; passing a build does not replace tests.


### B. Public assets

**`public/favicon.ico` — OWNER**

Open it to see: A binary browser-icon asset. Open/download as an image, not text.

If changed/deleted: Replacing supplies a new favicon asset; confirm it is referenced/loaded. Deleting a requested icon may leave a missing/default browser icon, not erase the shop.

**`public/llms.txt` — OWNER**

Open it to see: A plain-text public guide for AI readers: store scope, pages and contact/support guidance.

If changed/deleted: Update factual content when the shop changes. Removing loses this guide but does not block all AI readers.

**`public/placeholder.svg` — OWNER**

Open it to see: An SVG placeholder image for missing/example artwork; it is XML rather than a photo.

If changed/deleted: Replace references with real photos. Deleting only breaks places that still request it.

**`public/robots.txt` — OWNER / CONFIG**

Open it to see: Public crawler guidance allowing indexing and named AI crawlers. The build appends the sitemap location.

If changed/deleted: A Disallow change can block discovery. It is not a privacy/security system. Deleting leaves crawlers without these instructions.


### C. Pages and editable settings

**`src/App.tsx` — CODE**

Open it to see: The master route list and global helpers for metadata, tracking, live stock, notifications and query context.

If changed/deleted: Register new pages here before the catch-all. Deleting/breaking it stops the app. Removing a route does not delete its source file.

**`src/content/siteContent.ts` — OWNER**

Open it to see: Commented objects for brand, Home/About, FAQ, contact, socials, footer/menu and Shop Now.

If changed/deleted: Safest place for routine wording/photos. Invalid punctuation or deleting an object still read by a page can break the build/page. It is not confidential storage.

**`src/data/products.ts` — OWNER**

Open it to see: Typed collection/product arrays, store-wide discount and catalogue lookup helpers.

If changed/deleted: Changing affects all catalogue views/search/totals. Stable ids connect saved items to live stock. Deleting too many fixed-position collections can break Home.

**`src/data/shipping.ts` — OWNER**

Open it to see: Commented state-price list and shipping mode/threshold/message settings.

If changed/deleted: Changes affect new displayed checkout totals after publishing. Deleting breaks imports; changing this does not create an admin editor.

**`src/index.css` — OWNER / CODE**

Open it to see: Global HSL colour roles, font variables, Tailwind layers and shared visual/animation rules.

If changed/deleted: Small colour changes affect the whole shop. Deleting removes the styling foundation; inspect contrast and all major pages after editing.

**`src/main.tsx` — CODE**

Open it to see: The entry point mounting App into index.html and importing global CSS.

If changed/deleted: Do not remove the mount or CSS import casually; the app may become blank or unstyled.

**`src/pages/About.tsx` — CODE**

Open it to see: About page composition, two directly indexed story blocks, FAQ and contact CTA.

If changed/deleted: Deleting story data without adjusting these reads can break the page. Removing this file without adjusting App breaks the build.

**`src/pages/Cart.tsx` — CODE**

Open it to see: Bag line display, stock-adjusted quantities/totals, removal and checkout link.

If changed/deleted: Changes affect customer review before ordering. Totals must stay consistent with shop/shipping helpers.

**`src/pages/Checkout.tsx` — CODE**

Open it to see: Customer details, shipping preview, order payload/function call and request confirmation state.

If changed/deleted: High-risk money/stock flow. New fields require server allowance too. A GitHub edit here changes frontend only, not the deployed order function.

**`src/pages/Contact.tsx` — CODE**

Open it to see: Validated contact inputs, direct Formspree submission, status notices, support box and contact/social display.

If changed/deleted: A field addition must also update schema/state/payload. Deleting stops the support page and breaks existing support links/imports.

**`src/pages/Index.tsx` — CODE**

Open it to see: Home page composition, fixed-position collection layout, first-product selection and search placement.

If changed/deleted: Edit layout here, central copy elsewhere. Deleting requires replacing its App import/route.

**`src/pages/NotFound.tsx` — CODE**

Open it to see: Helpful unknown-address fallback and links home/shop.

If changed/deleted: Deleting without route changes breaks imports; removing its route leaves bad links without this helpful screen.

**`src/pages/ProductDetail.tsx` — CODE**

Open it to see: Slug lookup, gallery controls, quantity/actions, materials/description and related tiles.

If changed/deleted: Changes affect every product detail page. Removing without updating App breaks the build.

**`src/pages/Products.tsx` — CODE**

Open it to see: Shop banner, filters, base-price sorting, product grid, search placement and help link.

If changed/deleted: Changes affect shop and every query-based collection view. Its own labels/images are not all centralised.

**`src/pages/Wishlist.tsx` — CODE**

Open it to see: Saved-item grid, unavailable overlay, remove and move-to-bag actions.

If changed/deleted: Removing the page leaves saved browser data but no normal list screen; update its header link/route if intentionally replacing it.

**`src/vite-env.d.ts` — CONFIG**

Open it to see: TypeScript declarations for Vite browser environment fields.

If changed/deleted: Deleting can create type errors; it does not hold the actual secret values.


### D. Shared shop components

**`src/components/CartIcon.tsx` — CODE**

Open it to see: Bag icon link and stored-quantity badge, showing 9+ for larger counts.

If changed/deleted: Changes alter the header indicator, not stock. Badge quantity is not a reservation.

**`src/components/CollectionCard.tsx` — CODE**

Open it to see: Collection photo tile with name, description, link and wide/tall/default shapes.

If changed/deleted: Changes affect Home collection presentation. Requires a valid collection object, so missing indexed entries can fail.

**`src/components/FloatingShopButton.tsx` — CODE**

Open it to see: The round fixed left-side Shop Now link using central label/link/show settings.

If changed/deleted: Change size/position here; hide through central show flag. Deleting requires removing its Layout import/render.

**`src/components/Footer.tsx` — CODE**

Open it to see: Shared footer: contact/socials, first six collections, support links, legal placeholders and unconnected newsletter form.

If changed/deleted: Changes affect every page. Removing the newsletter UI does not remove subscribers because it currently stores none.

**`src/components/Header.tsx` — CODE**

Open it to see: Shared desktop/mobile navigation, collection menus, store name, wishlist and bag links.

If changed/deleted: Changes affect every page. Copy/links mostly read central content; check mobile menu separately.

**`src/components/Layout.tsx` — CODE**

Open it to see: Wraps pages with Header/Footer and animated main; renders floating Shop Now only on Home/About outside that main.

If changed/deleted: Moving fixed controls into transformed content can alter scroll anchoring. Deletion breaks all pages importing Layout.

**`src/components/LiveStock.tsx` — CODE**

Open it to see: Invisible helper that starts the shared live-stock hook once in App.

If changed/deleted: Removing stops automatic opening/tab-return reads; pages may fall back to starting counts.

**`src/components/NavLink.tsx` — CODE**

Open it to see: Reusable router-link wrapper supporting active/pending styles.

If changed/deleted: Only callers using it are affected. Removing a file still imported elsewhere breaks the build.

**`src/components/PriceTag.tsx` — CODE**

Open it to see: Reusable sale-price, old-price and percentage display.

If changed/deleted: Changing display must match salePrice/discountPercent. Deleting breaks product and wishlist imports.

**`src/components/ProductCard.tsx` — CODE**

Open it to see: Shared catalogue tile with photo, heart, discount/availability labels and quick-add control.

If changed/deleted: Changes affect Home, shop and related products; keep clicks from triggering the wrong navigation/action.

**`src/components/ProductSearch.tsx` — CODE**

Open it to see: Search box, suggestion photos/names/prices, clear button and Enter/Escape/outside-click handling.

If changed/deleted: Changes affect Home and shop search. The helper does ranking; this file does not filter the big shop grid.

**`src/components/QuantitySelector.tsx` — CODE**

Open it to see: Plus/minus quantity controls constrained by the supplied minimum/maximum.

If changed/deleted: Changing generic limits affects consumers; stock-specific callers must still cap to real availability.

**`src/components/ScrollToTop.tsx` — CODE**

Open it to see: Page-change scrolling and delayed scrolling to # section anchors.

If changed/deleted: Deleting can leave navigation at old scroll positions or stop FAQ/contact jumps.

**`src/components/Seo.tsx` — CODE**

Open it to see: Runtime titles, descriptions, canonical/robots/social tags and Organization/WebSite/Product structured data.

If changed/deleted: Removing weakens page-specific discovery. New public routes need explicit handling or they may be treated as not found/noindex.

**`src/components/SocialIcons.tsx` — CODE**

Open it to see: Six platform icons and hidden-placeholder logic for central social links.

If changed/deleted: Adding a platform needs a new supported identifier/icon. It links outward; it is not social feed synchronisation or message automation.

**`src/components/VisitorTracker.tsx` — CODE**

Open it to see: Invisible navigation helper calling Statcounter page-view sending on pathname changes.

If changed/deleted: Removing stops app navigation tracking even if identifiers are filled; does not erase historic Statcounter data.


### E. State, calculations and managed connection files

**`src/hooks/use-mobile.tsx` — CODE**

Open it to see: A browser-width hook reporting mobile below 768 pixels.

If changed/deleted: Changing affects controls that use this hook, not every Tailwind breakpoint/product grid.

**`src/hooks/use-toast.ts` — CODE**

Open it to see: Shared notification state and toast creation/update/dismiss helpers.

If changed/deleted: Changing affects notices across the shop. Removing breaks consumers; it is not email/SMS delivery.

**`src/hooks/useCart.ts` — CODE**

Open it to see: Local persisted bag operations: add/update/remove/clear, count and current subtotal.

If changed/deleted: Changing storage name loses access to previous saved bags. Do not turn bag additions into stock deductions.

**`src/hooks/useLiveStock.ts` — CODE**

Open it to see: Stock read on mount plus refresh when the document becomes visible again.

If changed/deleted: Changing refresh policy affects freshness, not protected database checks. No continuous realtime subscription exists here.

**`src/hooks/useWishlist.ts` — CODE**

Open it to see: Local saved-list add/remove/check/clear with persisted browser storage.

If changed/deleted: Changing the key resets access to old wishlists. It does not save customer lists in the backend.

**`src/integrations/supabase/client.ts` — MANAGED**

Open it to see: Generated browser client for the existing Lovable Cloud connection.

If changed/deleted: Do not manually replace addresses/keys or insert private credentials. Changes can disconnect stock/orders throughout the site.

**`src/integrations/supabase/previewAuthStorage.ts` — MANAGED**

Open it to see: Generated preview authentication/session storage helper.

If changed/deleted: Do not edit. It is platform support, not a implemented customer login page.

**`src/integrations/supabase/types.ts` — MANAGED**

Open it to see: Generated TypeScript shapes for the database API.

If changed/deleted: Regenerate through supported tooling after schema changes; editing types does not create/change an online table.

**`src/lib/discovery.ts` — CODE**

Open it to see: XML escaping, absolute sitemap construction and replacement of the robots sitemap line.

If changed/deleted: Changing can create bad discovery URLs. It is used by build tooling, not a customer page.

**`src/lib/liveStock.ts` — CODE**

Open it to see: Shared in-memory stock cache and read/refresh calls to the online table.

If changed/deleted: Do not add browser writes. Missing online data falls back to starting stock; cache changes affect all stock-dependent views.

**`src/lib/productSearch.ts` — CODE**

Open it to see: Normalisation, word/partial/limited-typo scores, result ordering and default eight-result limit.

If changed/deleted: Changing affects matching and must be tested; this is not an AI model or synonym catalogue.

**`src/lib/shipping.ts` — CODE**

Open it to see: Nigeria detection, contact/base/extra/free calculation and a local order-reference helper.

If changed/deleted: Changes affect checkout totals. The real submitted reference is generated by the server function, not this helper.

**`src/lib/shop.ts` — CODE**

Open it to see: Catalogue lookup, live-stock precedence, availability, maximum discount, cent rounding, subtotal and dollar formatting.

If changed/deleted: High-impact pricing rules. Keep tests when editing; changing a symbol alone does not convert currency.

**`src/lib/utils.ts` — CODE**

Open it to see: The shared cn helper for combining CSS class names.

If changed/deleted: Deleting breaks many UI files; not a place for visible copy or product prices.

**`src/lib/visitorTracking.ts` — OWNER / CODE**

Open it to see: Commented Statcounter identifiers, readiness switch and page-view script injection.

If changed/deleted: Fill real installation values to enable; placeholders disable. Removing breaks tracker imports but does not delete external analytics history.


### F. Tests

**`src/test/discovery.test.ts` — TEST**

Open it to see: Tests sitemap URLs, one robots sitemap directive and the current public site address.

If changed/deleted: Update concrete expected address when changing it; deleting reduces detection of discovery regressions.

**`src/test/example.test.ts` — TEST**

Open it to see: Starter test asserting true.

If changed/deleted: Safe to replace with meaningful tests; passing this alone proves nothing about the shop.

**`src/test/liveStock.test.ts` — TEST**

Open it to see: Tests starting fallback, online-stock precedence, sold-out state and negative-count clamping.

If changed/deleted: Deleting reduces stock-rule coverage. It does not query or change production stock.

**`src/test/productSearch.test.ts` — TEST**

Open it to see: Checks a name match, partial typing and empty search.

If changed/deleted: Deleting reduces search coverage; it does not test every typo, synonym or dropdown interaction.

**`src/test/setup.ts` — CODE / TEST**

Open it to see: Browser-test setup, DOM matchers and a matchMedia stub.

If changed/deleted: Deleting may make browser-oriented tests fail. Does not run as customer page content.

**`src/test/shipping.test.ts` — TEST**

Open it to see: Checks state fees, threshold/heavy extras, outside-Nigeria/all/state contact modes and reference format/sample uniqueness.

If changed/deleted: Update deliberate rule changes; sample uniqueness is not a permanent database guarantee.

**`src/test/shop.test.ts` — TEST**

Open it to see: Concrete sale values, larger-discount behaviour, unavailable lines, quantity cap and cent totals.

If changed/deleted: Keep or replace with equally concrete tests before price-rule changes; sample fixtures are not current live stock.

**`src/test/visitorTracking.test.ts` — TEST**

Open it to see: Tests tracking stays off for placeholders/missing values and ready when both identifiers are filled.

If changed/deleted: Deleting reduces readiness coverage; it does not prove an external analytics dashboard received a visit.


### G. Reusable UI library: every file

**`src/components/ui/accordion.tsx` — CODE / UI**

Open it to see: Expandable question/answer sections; used for FAQ. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/alert-dialog.tsx` — CODE / UI**

Open it to see: A blocking confirmation dialog for important actions. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/alert.tsx` — CODE / UI**

Open it to see: A styled inline warning/information message. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/aspect-ratio.tsx` — CODE / UI**

Open it to see: Keeps a framed element in a chosen width/height ratio. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/avatar.tsx` — CODE / UI**

Open it to see: A small identity image with a fallback. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/badge.tsx` — CODE / UI**

Open it to see: A short status/category label. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/breadcrumb.tsx` — CODE / UI**

Open it to see: A linked trail showing where a visitor is. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/button.tsx` — CODE / UI**

Open it to see: The shared Button styles, sizes and variants used across the shop. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/calendar.tsx` — CODE / UI**

Open it to see: A date-selection calendar control, not a booking system. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/card.tsx` — CODE / UI**

Open it to see: Reusable framed content structure. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/carousel.tsx` — CODE / UI**

Open it to see: A sliding/scrolling item presentation, not the product page gallery logic itself. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/chart.tsx` — CODE / UI**

Open it to see: Chart display helpers, not an installed sales dashboard. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/checkbox.tsx` — CODE / UI**

Open it to see: A binary selection with checked/unchecked states. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/collapsible.tsx` — CODE / UI**

Open it to see: A generic expandable/collapsible content region. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/command.tsx` — CODE / UI**

Open it to see: A searchable command/list control, not this shop's product-search ranking. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/context-menu.tsx` — CODE / UI**

Open it to see: An action menu opened through context interaction. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/dialog.tsx` — CODE / UI**

Open it to see: A modal overlay/popup. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/drawer.tsx` — CODE / UI**

Open it to see: A sliding panel often used on smaller screens. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/dropdown-menu.tsx` — CODE / UI**

Open it to see: A popup action menu. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/form.tsx` — CODE / UI**

Open it to see: Shared integration helpers for structured form controls/validation. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/hover-card.tsx` — CODE / UI**

Open it to see: A small information popup linked to hover/focus. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/input-otp.tsx` — CODE / UI**

Open it to see: A multi-slot one-time-code input; no customer OTP login is implemented by its presence. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/input.tsx` — CODE / UI**

Open it to see: The styled single-line text input used by forms. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/label.tsx` — CODE / UI**

Open it to see: A styled label for a form control. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/menubar.tsx` — CODE / UI**

Open it to see: A desktop-style row of action menus. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/navigation-menu.tsx` — CODE / UI**

Open it to see: Reusable navigation menu patterns. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/pagination.tsx` — CODE / UI**

Open it to see: Controls for numbered pages; the current catalogue is not paginated just because this exists. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/popover.tsx` — CODE / UI**

Open it to see: A small floating panel anchored to a control. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/progress.tsx` — CODE / UI**

Open it to see: A progress indicator. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/radio-group.tsx` — CODE / UI**

Open it to see: A mutually exclusive choice group. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/resizable.tsx` — CODE / UI**

Open it to see: Panels with adjustable sizes. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/scroll-area.tsx` — CODE / UI**

Open it to see: A controlled scrolling region. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/select.tsx` — CODE / UI**

Open it to see: The dropdown selection control used for shop sorting. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/separator.tsx` — CODE / UI**

Open it to see: A visual dividing line. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/sheet.tsx` — CODE / UI**

Open it to see: A side-panel/dialog pattern. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/sidebar.tsx` — CODE / UI**

Open it to see: A reusable side-navigation layout; not a built owner admin area. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/skeleton.tsx` — CODE / UI**

Open it to see: Placeholder shapes while content is loading. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/slider.tsx` — CODE / UI**

Open it to see: A numeric range selection control. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/sonner.tsx` — CODE / UI**

Open it to see: The alternative global toast/notices wrapper. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/switch.tsx` — CODE / UI**

Open it to see: A binary on/off control; not an installed online settings editor. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/table.tsx` — CODE / UI**

Open it to see: Styled data table building blocks, not a saved order-history screen. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/tabs.tsx` — CODE / UI**

Open it to see: A set of selectable views. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/textarea.tsx` — CODE / UI**

Open it to see: A styled multi-line text input used in checkout notes. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/toast.tsx` — CODE / UI**

Open it to see: The shared short popup notification building blocks. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/toaster.tsx` — CODE / UI**

Open it to see: Renders notifications created by the toast hook. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/toggle-group.tsx` — CODE / UI**

Open it to see: A group of pressable selection controls. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/toggle.tsx` — CODE / UI**

Open it to see: A pressable on/off control. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/tooltip.tsx` — CODE / UI**

Open it to see: A short explanatory popup associated with a control. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

**`src/components/ui/use-toast.ts` — CODE / UI**

Open it to see: Re-exports the shared toast hook for UI consumers. Opening shows reusable React control code, not product data.

If changed/deleted: Changing shared styles/behaviour affects every importer. Deleting breaks imports if used; an unused control can be removed only after searching all references. Its presence alone does not add a business feature.

### H. This handbook and non-source folders

**`docs/Jelilat-Decor-Website-Handbook.md` — DOCUMENT**

Readable/editable handbook source. Change it when you intentionally change the shop; no live functionality changes from editing it. Deleting loses the source guide.

**`docs/Jelilat-Decor-Website-Handbook.pdf` — DOCUMENT**

The downloadable formatted snapshot of this handbook. Binary: download or preview rather than use the pencil to edit. It is not automatically regenerated from Markdown. Deleting removes the portable guide, not the shop.

**`node_modules/` and `dist/` — GENERATED**

Installed packages and generated website output. Normally excluded from GitHub source. Regenerate with the package manager/build; do not use them as owner editing locations or deliver them as a source backup.

**`*.tsbuildinfo`, `.oj-cache/`, logs and editor folders — GENERATED**

Temporary/tool caches and local diagnostics may exist in an editing workspace but are not the website's owner settings. They can be regenerated as appropriate. Do not store content or secrets in them.

**`.lovable/vite.config.ts` — PLATFORM TOOLING, if present**

An auxiliary preview/tooling file, separate from the main root Vite configuration. It is not the GitHub Pages workflow. Leave platform-generated preview configuration alone.

**`.git` and other platform repository metadata — DO NOT EDIT**

Version-control/platform internals, not part of the website source handbook. Do not copy, delete or replace them as a way to change your site.

**Future `public/images/` — OWNER ASSETS**

Your own uploaded photos can live here; the current repository does not yet contain this folder. Adding a photo does not display it until the content/catalogue references its correct address.

## 22. A reusable release worksheet

Use a new copy of this checklist for each larger change. Keep customer records private; this worksheet is for configuration decisions, not personal data.

- Change title and date: ____________________
- Visitor result expected: ____________________
- Files changed: ____________________
- Public words/images/prices reviewed: ____________________
- Currency, discount and shipping examples checked: ____________________
- Product ids/slugs preserved or redirects planned: ____________________
- Online stock before/after any test: ____________________
- New secrets/services required: ____________________
- Cloud changes applied/deployed separately, if needed: ____________________
- Automated tests passed: ____________________
- Phone and desktop page checks passed: ____________________
- Formspree test record/ref checked privately: ____________________
- Actions commit/release succeeded: ____________________
- Actual public URL tested, including refresh: ____________________
- Recovery version and stock-reconciliation plan recorded: ____________________
- Handbook/README/roadmap updated: ____________________

## 23. Quick glossary and final ownership checklist

- **Repository:** the GitHub folder holding source and its history.
- **Source file:** editable instructions, not necessarily a separate website page.
- **Page / route:** a view at an address such as `/contact`.
- **Component:** a reusable part such as header, tile or button.
- **Hook:** shared state/behaviour used by components, such as bag storage.
- **Helper / lib:** reusable calculations or support functions.
- **Array:** a list between square brackets.
- **Object:** grouped fields between curly brackets.
- **Id:** stable identifier connecting records; keep it unchanged for routine edits.
- **Slug:** the readable address part, normally lowercase with dashes.
- **Commit:** a named saved source change in history.
- **Branch:** a separate line of source changes; not automatically a deployed preview.
- **Build:** converting source to the files a browser can serve.
- **Deploy / publish:** making a build available at the public address.
- **Frontend:** the pages and browser code; GitHub Pages hosts this.
- **Backend / Lovable Cloud:** online data and protected server functions.
- **Migration:** a deliberate online database-structure change, with a recorded history.
- **Webhook:** a provider's server notification about an event, such as verified payment.
- **Idempotency:** handling a repeated event/request without doing the same business action twice.
- **Local storage:** that browser's saved data, not a shared customer account.
- **Canonical:** metadata telling crawlers the preferred public address.
- **Sitemap:** a generated list of public URLs for discovery.
- **Noindex:** a request not to list a page in search, not access protection.
- **Secret:** a private credential that must not appear in GitHub/browser code.

### Before accepting paid business

Confirm real product photos/details/prices/stock; set real delivery rules and your currency; replace the placeholder address and validate opening hours; check all intended social profiles; create legal/privacy/consent pages; decide whether to hide or implement the newsletter; reconcile test orders privately; strengthen server catalogue/destination validation, order records, uniqueness, anti-abuse and duplicate handling; connect and test payments before calling a request paid; then add customer messages and AI only with their appropriate controls.

### What you can do independently today

You can update text/photos, FAQ, contacts/socials, product descriptions/prices, product/shop sales, shipping settings, optional section visibility and public metadata through the documented files. You can read GitHub history, publish frontend changes, test the visible flows and give a precise feature brief to any maintainer.

Live stock and other Cloud maintenance require authorised online controls. Payment, emails, SMS/WhatsApp automation, AI support and an owner admin dashboard still need new implementation. Keeping those boundaries clear protects your customers and helps you move forward without guessing.

### Sources and maintenance note

This guide was written from the actual tracked project files, current tests and supported Lovable/GitHub workflows inspected on 11 December 2026. It is not an audit of your GitHub account, public deployment, Formspree account, legal compliance or payment-provider eligibility. After a substantial feature change, revise the Markdown and generate a new versioned PDF rather than assuming this snapshot has updated itself.
