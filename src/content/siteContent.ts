/* =============================================================================
 *  SITE CONTENT — EDIT YOUR WEBSITE HERE
 * =============================================================================
 *  Almost every word and photo on the website lives in this one file.
 *
 *  HOW TO EDIT
 *  1. Change only the text between the quotes "like this".
 *     Keep the quotes, commas and brackets exactly where they are.
 *  2. To change a PHOTO, replace the web address (https://...) with a new one.
 *     Tip: put your own photo in the "public" folder (e.g. public/hero.jpg)
 *     and write "/hero.jpg" here instead of the web address.
 *  3. Lists in [ square brackets ] can grow or shrink: copy one { ... },
 *     paste it after a comma, and change its words.
 *  4. Save the file — the website updates by itself.
 *
 *  WHERE ELSE TO EDIT
 *  - Products & collections (names, prices, photos):  src/data/products.ts
 *  - Colors and fonts:                                 src/index.css (top of file)
 *  - Browser tab title / link preview text:            index.html
 *  - Turning whole sections on/off:                    "show" switches below
 * ============================================================================= */

/* -----------------------------------------------------------------------------
 *  BRAND — your store name and contact details (used in many places)
 * --------------------------------------------------------------------------- */
/* SHOP CURRENCY — the currency every price and shipping fee is written in.
 * Use "NGN" for naira or "USD" for dollars. Changing this does NOT convert
 * numbers. Product prices have one home: public.products in the shop database.
 * The products file is only a loading/offline backup. Convert shipping fees in
 * src/data/shipping.ts and regenerate the separate functions together. */
export const shopCurrency: string = "NGN";

export const brand = {
  name: "Jelilat Decor", // Logo text in the top bar and footer

  /* ---------------------------------------------------------------------------
   *  YOUR WEBSITE ADDRESS — edit this ONE line whenever the address changes
   * -------------------------------------------------------------------------
   *  What it is used for:
   *   - the "canonical" link on every page (tells Google which address is the
   *     real one, so your pages are not counted as duplicates)
   *   - the preview card people see when they share a link on social media
   *   - the sitemap.xml and robots.txt files search engines read
   *
   *  CHANGE IT WHEN:
   *   - you buy your own domain (e.g. https://jelilatdecor.com)
   *   - your GitHub Pages address changes (new username or new repository name)
   *   - the site ever moves into a sub-folder of the address
   *
   *  RULES: keep the "https://", keep the quote marks, and do NOT put a slash
   *  "/" at the end. Nothing else needs editing — the sitemap and every page
   *  pick the new address up by themselves at the next publish.
   *
   *  NOTE: your repository is aesthetic-home-decor-and-suprise-store, so GitHub
   *  serves the site from that sub-folder of the address. The deploy
   *  workflow works that out on its own — you never have to change a folder.
   * ------------------------------------------------------------------------- */
  siteUrl: "https://jelilat25.github.io/aesthetic-home-decor-and-suprise-store",

  tagline: "Curated home objects and lifestyle pieces for considered living.",
  email: "jelilatoluwatosinabdullateef25@gmail.com", // Used by every "Get in Touch" / contact link
  openingHours: "Mon–Fri, 9am–6pm CET",
  /** Short returns line shown on product and bag pages. */
  returnsNote: "Within 3 days of delivery",
  instagramHandle: "@jelilat_ao",
  instagramUrl: "https://www.instagram.com/jelilat_ao",

  // Phone number shown in the footer and on the Contact page.
  // Write it the way people should read it, e.g. "+234 801 234 5678"
  phone: "+234 907 586 0492",
  // Your address (shown in the footer and on the Contact page)
  // PLACEHOLDER — replace with your full street address when you have one.
  address: "Lagos, Nigeria",
};

/* -----------------------------------------------------------------------------
 *  SOCIAL MEDIA — icons shown in "Follow Us" (home page), the footer and
 *  the Contact page.
 *  HOW TO EDIT: paste your page link between the quotes after url:.
 *   - Any link left as "to be added" is HIDDEN automatically, so no broken icons.
 *   - WhatsApp link format: "https://wa.me/2348012345678"
 *     (your number with country code, no +, spaces or dashes)
 *   - Do not change the "platform" words — they choose the logo.
 *   - Change the order by moving lines up or down.
 * --------------------------------------------------------------------------- */
export const socialLinks: {
  platform: "instagram" | "tiktok" | "facebook" | "linkedin" | "youtube" | "whatsapp";
  label: string;
  url: string;
}[] = [
  { platform: "instagram", label: "Instagram", url: "https://www.instagram.com/jelilat_ao" },
  { platform: "tiktok", label: "TikTok", url: "https://www.tiktok.com/@jelilat_ao" },
  { platform: "facebook", label: "Facebook", url: "https://www.facebook.com/jelilatoluwatosin.abdullateef" },
  { platform: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/in/jelilat" },
  { platform: "youtube", label: "YouTube", url: "https://www.youtube.com/@JelilatDataInsights" },
  { platform: "whatsapp", label: "WhatsApp", url: "https://wa.me/2349075860492" },
];

/* -----------------------------------------------------------------------------
 *  CONTACT US PAGE (/contact)
 * --------------------------------------------------------------------------- */
export const contactContent = {
  /* FORMSPREE — where form messages are sent.
   * 1. Sign in at formspree.io and create a form.
   * 2. Copy its link (looks like "https://formspree.io/f/abcd1234").
   * 3. Paste it between the quotes below and save.
   * While it says "to be added", the form shows a note and sends nothing. */
  formspreeUrl: "https://formspree.io/f/mnpvjkpb",

  smallTitle: "Contact & Support",
  title: "Let's Talk",
  /* SHIPPING & RETURNS box — shown beside the form. The footer
   * "Shipping & Returns" link jumps here. Edit the words freely. */
  shippingReturns: {
    title: "Shipping & Returns",
    points: [
      "Click to fill the contact form and you will get a response in less than 24 hours.",
      "All products will only be accepted back if they are still as delivered.",
      "Returns must be requested within three days of delivery.",
    ],
  },
  text: "Questions about a piece, an order, or a custom request? Send us a message and we'll reply as soon as we can.",
  detailsTitle: "Reach Us Directly",
  socialTitle: "Follow Us",
  form: {
    nameLabel: "Name",
    emailLabel: "Email",
    phoneLabel: "Phone number",
    messageLabel: "Message",
    buttonText: "Send Message",
    sendingText: "Sending…",
    successTitle: "Message sent",
    successText: "Thank you — we'll be in touch soon.",
    errorText: "Something went wrong. Please try again or email us directly.",
    notReadyText: "The contact isn't connected yet. Please email us directly for now.",
  },
};

/* -----------------------------------------------------------------------------
 *  CUSTOMER EMAILS — sent through your Brevo account after an order.
 *  You can use {name}, {reference} and {brand} inside the wording.
 *  After editing, the shop functions in your separate project must be
 *  rebuilt and deployed again for the change to reach customers.
 * --------------------------------------------------------------------------- */
export const orderEmailContent = {
  senderName: brand.name, // The "from" name customers see
  senderEmail: "abdullateefjelilat25@gmail.com", // Must be a verified sender in Brevo
  replyTo: "abdullateefjelilat25@gmail.com", // Where customer replies go
  /* Sent once, right after an order is accepted. */
  orderConfirmed: {
    subject: "We received your order {reference}",
    heading: "Thank you for your order, {name}",
    intro: "We have received your order and are getting it ready. Here is a copy of what you ordered.",
    paymentNote: "Payment status: Pending. Complete payment through our secure Bachs page; we will email you once it is confirmed.",
    buttonText: "View your order",
    footer: "You received this email because an order was placed at {brand} with this address. If this was not you, simply reply to this email.",
  },
  /* Sent once, only after Bachs securely confirms the payment. */
  paymentConfirmed: {
    subject: "Payment confirmed for {reference}",
    heading: "Thank you, {name} — your payment is confirmed",
    intro: "Bachs has confirmed your payment to {brand}. Your order is now being prepared.",
    buttonText: "View your order",
    footer: "Keep {reference} for your records. You received this email because you paid for an order at {brand}.",
  },
};

/* -----------------------------------------------------------------------------
 *  TOP MENU (header)
 * --------------------------------------------------------------------------- */
export const headerContent = {
  collectionsLabel: "Collections",
  // Links shown in the top menu. "to" is the page address — leave it as is.
  links: [
    { to: "/products", label: "Shop All" },
    { to: "/about", label: "About" },
    { to: "/contact", label: "Contact & Support" },
    { to: "/account", label: "Account" },
  ],
  // Extra link only shown in the phone menu
  mobileExtraLinks: [{ to: "/cart", label: "Shopping Bag" }],
  wishlistEmpty: "Your wishlist is empty",
};

/* -----------------------------------------------------------------------------
 *  ACCOUNT PAGE — the words customers see when they sign up, sign in and
 *  look at their own orders.
 *  HOW TO EDIT: change only the text between the quotes "like this".
 *  {email} in confirmationNotice is replaced with the customer's email address.
 * --------------------------------------------------------------------------- */
export const accountContent = {
  forgotPassword: "Forgot password?",
  forgotTitle: "Reset your password",
  resetEmailButton: "Send reset link",
  resetEmailSent: "If an account exists for this email, a reset link will arrive shortly. Check your inbox and spam folder.",
  guestReturnHelp: "Ordered without a password? Use an email sign-in link to return to your orders.",
  resetTitle: "Choose a new password",
  newPasswordLabel: "New password",
  confirmPasswordLabel: "Confirm new password",
  passwordMismatch: "Your passwords don't match.",
  resetButton: "Save new password",
  resetSuccess: "Your password has been updated. You can now use it to sign in.",
  resetInvalid: "This reset link is missing, expired or already used. Return to Account and request a new one.",
  returnToAccount: "Return to Account",
  orderDetailsTitle: "Order details",
  deliveryTitle: "Delivery progress",
  shippingTitle: "Deliver to",
  shippingUnavailable: "Shipping details are not available for this order.",
  shippingFeeLabel: "Shipping",
  orderDateLabel: "Placed",
  totalLabel: "Order total",
  summaryOrders: "Orders",
  summaryOnTheWay: "On the way",
  summaryDelivered: "Delivered",
  statusSteps: ["Awaiting Payment", "Processing", "Shipped", "Delivered", "Received"],
  title: "Your Account",
  intro:
    "Your orders and delivery updates, in one place.",
  signInTitle: "Sign in",
  signUpTitle: "Create an account",
  nameLabel: "Your name",
  emailLabel: "Email address",
  passwordLabel: "Password",
  passwordHelp: "Use at least 8 characters.",
  signInButton: "Sign in",
  signUpButton: "Create account",
  switchToSignUp: "New here? Create an account",
  switchToSignIn: "Already have an account? Sign in",
  emailSignInTitle: "Sign in with an email link",
  emailSignInButton: "Send sign-in link",
  emailSignInSent: "Check your inbox and spam folder for your sign-in link. Open it to access your account.",
  requestError: "We couldn't complete that request. Please try again.",
  ordersError: "We couldn't load your orders. Please try again.",
  retryButton: "Try again",
  orderAccepted: "Your order request has been received. We'll contact you to arrange payment and delivery.",
  onlineOrderAccepted: "Your order has been received. Use Pay now below whenever you are ready to complete secure payment.",
  paymentPageError: "Your order is safe, but the payment page could not open. Use Pay now below to try again.",
  paymentReturned: "Bachs is confirming your payment. This page will refresh automatically; only a confirmed payment is marked Paid.",
  paymentConfirmed: "Payment confirmed. Your order is now being prepared.",
  paymentCancelled: "Your payment was not completed. Your order is safe; use Pay now when you are ready.",
  paymentFailed: "The last payment did not succeed. You can try again with another payment method.",
  payNow: "Pay now",
  openingPayment: "Opening secure payment…",
  orderUnderReview: "Your order request is being checked. Please don't submit it again; we'll contact you shortly.",
  guestAccess: "Your latest order",
  guestEmailLine: "Order email",
  guestHistory: "See all your orders with an email sign-in link. No password or signup form needed.",
  guestHistoryButton: "Email me a sign-in link",
  leaveGuest: "Close order access",
  refreshOrders: "Refresh orders",
  busyNotice: "One moment…",
  confirmationNotice:
    "Almost done: we sent a confirmation link to {email}. Open it, then sign in.",
  signedInGreeting: "Hello",
  emailLine: "Signed in as",
  ordersTitle: "Your orders",
  ordersEmpty: "No orders to display yet.",
  paymentLine: "Payment",
  browseButton: "Browse products",
  signOutButton: "Sign out",
  verificationTitle: "Email verification",
  verificationOptional: "For added safety, verify your email.",
  verificationButton: "Verify email",
  verificationSent: "Email link requested. Check your inbox and spam folder, then open the sign-in link to confirm access to your email.",
  verificationError: "We couldn't request your email link. Please try again.",
};

/* -----------------------------------------------------------------------------
 *  FOOTER (bottom of every page)
 * --------------------------------------------------------------------------- */
export const footerContent = {
  newsletterTitle: "Stay Connected",
  newsletterPlaceholder: "Your email",
  collectionsTitle: "Collections",
  exploreTitle: "Explore",
  exploreLinks: [
    { to: "/products", label: "Shop All" },
    { to: "/about", label: "Our Story" },
    { to: "/contact", label: "Contact & Support" },
    { to: "/cart", label: "Shopping Bag" },
  ],
  supportTitle: "Support",
  // "to" is the page on this site the link opens. "#..." jumps to a section on that page.
  supportLinks: [
    { to: "/contact#shipping-returns", label: "Shipping & Returns" },
    { to: "/contact#contact-form", label: "Care Guide" },
    { to: "/about#faq", label: "FAQ" },
  ],
  contactTitle: "Contact",
  socialTitle: "Follow Us", // Heading above the social icons in the footer
  copyright: "All rights reserved.", // The year and store name are added automatically
  legalLinks: [
    { href: "#", label: "Privacy Policy" },
    { href: "#", label: "Terms of Service" },
    { href: "#", label: "Cookie Policy" },
  ],
};

/* -----------------------------------------------------------------------------
 *  HOME PAGE — sections appear top to bottom in this order
 *  Set show: false to hide a section completely.
 * --------------------------------------------------------------------------- */
/* FLOATING SHOP BUTTON — shown at the bottom-left on Home and About.
 * Change label to rename it; set show: false to hide it. */
export const floatingShopContent = {
  show: true,
  label: "Shop Now",
  link: "/products",
};

export const homeContent = {
  // 1. Big photo at the very top
  hero: {
    show: true,
    image: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1920&q=80",
    imageAlt: "Curated home lifestyle",
    smallTitle: "Curated for Considered Living",
    titleLine1: "Objects of",
    titleLine2Italic: "Quiet Beauty",
    text: "Handcrafted home goods and lifestyle pieces designed to bring warmth and intention to everyday moments.",
    buttonText: "Shop Now",
    buttonLink: "/products",
    scrollLabel: "Scroll",
  },

  // 2. One highlighted collection (photo + text)
  featuredCollection: {
    show: true,
    // Must match a collection "id" in src/data/products.ts (e.g. "lighting", "ceramics")
    collectionId: "lighting",
    smallTitle: "Featured Collection",
    text: "Discover sculptural forms that cast warmth and shadow, designed to transform any space into a sanctuary of light.",
    buttonPrefix: "Shop", // Button reads e.g. "Shop Lighting"
  },

  // 3. Row of newest products (taken from src/data/products.ts)
  latestProducts: {
    show: true,
    smallTitle: "Just Arrived",
    title: "Latest Products",
    howMany: 4,
    viewAllText: "View All",
    viewAllMobileText: "View All Products",
  },

  // 4. Grid of collection photos (first 6 collections in products.ts)
  collections: {
    show: true,
    smallTitle: "Browse By",
    title: "Collections",
  },

  // 5. Short "about us" block
  about: {
    show: true,
    smallTitle: "About Us",
    headline: "We believe in the beauty of slow living—in objects made with care, materials that age gracefully, and spaces that invite",
    headlineItalicEnd: "pause.",
    text: "Every piece in our collection is selected for its material integrity, its maker's story, and its ability to endure beautifully. We work with artisans who share our commitment to craft and sustainability.",
    buttonText: "Read Our Story",
  },

  // 6. Instagram photo strip (add or remove photo addresses freely)
  instagram: {
    show: true,
    smallTitle: "Follow Us",
    text: "Join our community and get inspired by curated spaces and behind-the-scenes moments.",
    images: [
      "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=400&q=80",
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=400&q=80",
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=400&q=80",
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400&q=80",
      "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=400&q=80",
      "https://images.unsplash.com/photo-1578500494198-246f612d3b3d?w=400&q=80",
    ],
  },
};

/* -----------------------------------------------------------------------------
 *  ABOUT PAGE — sections appear top to bottom in this order
 * --------------------------------------------------------------------------- */
export const aboutContent = {
  hero: {
    show: true,
    image: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=1920&q=80",
    imageAlt: "Artisan workshop",
    smallTitle: "Our Story",
    titleLine1: "Curating Beauty",
    titleLine2Italic: "for Living",
    text: "Objects made with care, materials that age gracefully, and spaces that invite pause.",
  },

  philosophy: {
    show: true,
    smallTitle: "Our Philosophy",
    text: "We believe that the objects we surround ourselves with should tell stories, age beautifully, and bring quiet",
    italicEnd: "joy",
    textEnd: " to everyday moments.",
  },

  // Two photo + text blocks. Each "paragraphs" list can hold as many paragraphs as you like.
  storyBlocks: [
    {
      smallTitle: "The Beginning",
      titleLine1: "A Personal Quest",
      titleLine2Italic: "for Meaning",
      paragraphs: [
        "Jelilat Decor began as a personal quest—a search for objects that felt meaningful in an age of disposable everything. After years of collecting and curating, we opened our doors to share these discoveries with others who value craftsmanship over convenience.",
        "What started as a small collection has grown into a carefully edited selection of home goods and lifestyle pieces, each chosen for its ability to bring warmth, texture, and intention to the spaces we inhabit.",
      ],
      image: "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=1200&q=80",
      imageAlt: "Living space",
    },
    {
      smallTitle: "Our Approach",
      titleLine1: "From Workshop",
      titleLine2Italic: "to Home",
      paragraphs: [
        "Every piece in our collection passes through our hands before reaching yours. We visit workshops, meet makers, and learn the stories behind each object. This personal connection ensures that what we offer isn't just beautiful—it's honest.",
        "We prioritize natural materials, traditional techniques, and makers who share our values. Whether it's a hand-thrown ceramic vessel or a solid oak table built to last generations, we believe in objects that get better with time, not worse.",
      ],
      image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1200&q=80",
      imageAlt: "Artisan hands at work",
    },
  ],

  // Wide photo with a quote between the two story blocks
  quoteBanner: {
    show: true,
    image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1920&q=80",
    imageAlt: "Workshop detail",
    before: "\u201CBeauty lies in the",
    italic: "imperfection",
    after: "of things made by hand\u201D",
  },

  /* FREQUENTLY ASKED QUESTIONS — shown on the About page where "Our Values" was.
   * The footer "FAQ" link jumps straight here.
   * To add a question: copy one { question: "...", answer: "..." }, line, paste it
   * below the last one and change the words. To remove one, delete its line.
   * Set show: false to hide the whole section. */
  faq: {
    show: true,
    smallTitle: "Need Help?",
    title: "Frequently Asked Questions",
    items: [
      { question: "How long does delivery take?", answer: "Orders within Lagos usually arrive in 1–3 working days. Other states in Nigeria take 3–7 working days. We will confirm the timing when we contact you about your order." },
      { question: "How much is shipping?", answer: "Shipping depends on your state and the size of the item. You will see the fee at checkout, or we will contact you with the fee after you place your order." },
      { question: "Can I return an item?", answer: "Yes. Items are only accepted back if they are still exactly as delivered and you contact us within three days of delivery. Fill in the contact form to start a return." },
      { question: "Do you deliver outside Nigeria?", answer: "Yes. For orders outside Nigeria we will contact you with the shipping fee after your order is confirmed." },
      { question: "How do I pay for my order?", answer: "Place your order request on the site and we will contact you with payment details and confirm your delivery." },
      { question: "How do I care for my pieces?", answer: "Care depends on the material. Send us a message through the contact form with the item name and we will send you care advice." },
    ],
  },

  imageStrip: {
    show: true,
    images: [
      { src: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&q=80", alt: "Handcrafted ceramics" },
      { src: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=800&q=80", alt: "Styled living space" },
      { src: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&q=80", alt: "Artisan textiles" },
    ],
  },

  contact: {
    show: true,
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1920&q=80",
    smallTitle: "Let's Connect",
    title: "Have a Question?",
    text: "We're always happy to discuss our pieces, our makers, or help you find exactly what you're looking for.",
    buttonText: "Get in Touch",
    buttonLink: "/contact#contact-form", // Where the button goes: the form on the Contact & Support page
  },
};
