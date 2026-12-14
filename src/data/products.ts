/* =============================================================================
 *  PRODUCTS & COLLECTIONS — EDIT YOUR SHOP HERE
 * =============================================================================
 *  COLLECTIONS (first list): the groups shown in the menu and on the home page.
 *    id / slug   short name with no spaces (keep them the same as each other)
 *    name        title shown on the site
 *    image       photo web address (or "/my-photo.jpg" saved in the public folder)
 *
 *  PRODUCTS (second list): every item for sale.
 *    id          unique number/text for each product
 *    slug        web address of the product page, lowercase-with-dashes, unique
 *    collection  must match a collection "id" above
 *    price       BACKUP only, in naira. The real price is the one in your shop
 *                database; the site shows that and checkout charges it.
 *    images      list of photo addresses — the first one is the main photo
 *    new: true   shows the product as "New"; featured: true highlights it
 *    stock       the STARTING number of what you have. 0 = shows "Not
 *                available" everywhere and can't be bought. Customers can't
 *                put more than this in their bag.
 *                NOTE: as soon as an order is confirmed, the real count is
 *                kept in the backend stock table and changes by itself. This
 *                line is only the starting point, and the number used if the
 *                backend can't be reached. To change the live count, ask in
 *                chat (it is not edited in this file).
 *    salePercent optional sale on ONE product, e.g. salePercent: 20 = 20% off.
 *                Delete the line (or set 0) to end the sale.
 *
 *  WHOLE-SHOP SALE: change `storeSale.percentOff` just below (0 = no sale).
 *  If a product has its own salePercent too, the bigger discount is used.
 *
 *  To ADD a product: copy one whole { ... }, block, paste it below, change it.
 *  To REMOVE a product: delete its whole { ... }, block including the comma.
 * ============================================================================= */

export interface Collection {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  heroImage?: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  collection: string;
  price: number;
  description: string;
  longDescription: string;
  materials: string;
  dimensions?: string;
  images: string[];
  featured?: boolean;
  new?: boolean;
  stock?: number;
  salePercent?: number;
  /** Extra shipping per piece for large/heavy items (see src/data/shipping.ts). */
  shippingExtra?: number;
}

/* WHOLE-SHOP SALE — e.g. percentOff: 15 takes 15% off every product.
 * Set back to 0 when the sale ends. */
export const storeSale = {
  percentOff: 0,
};

export const collections: Collection[] = [
  {
    id: "lighting",
    name: "Lighting",
    slug: "lighting",
    description: "Sculptural forms that cast warmth and shadow",
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&q=80",
    heroImage: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=1920&q=80",
  },
  {
    id: "ceramics",
    name: "Ceramics",
    slug: "ceramics",
    description: "Handcrafted vessels shaped by patient hands",
    image: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&q=80",
    heroImage: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=1920&q=80",
  },
  {
    id: "furniture",
    name: "Furniture",
    slug: "furniture",
    description: "Timeless pieces built for generations",
    image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
    heroImage: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1920&q=80",
  },
  {
    id: "textiles",
    name: "Textiles",
    slug: "textiles",
    description: "Natural fibers woven with intention",
    image: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=800&q=80",
    heroImage: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1920&q=80",
  },
  {
    id: "objects",
    name: "Objects & Vases",
    slug: "objects",
    description: "Curated details that complete a space",
    image: "https://images.unsplash.com/photo-1578500494198-246f612d3b3d?w=800&q=80",
    heroImage: "https://images.unsplash.com/photo-1578500494198-246f612d3b3d?w=1920&q=80",
  },
  {
    id: "seasonal",
    name: "Seasonal Collection",
    slug: "seasonal",
    description: "Limited pieces inspired by the changing light",
    image: "https://images.unsplash.com/photo-1602028915047-37269d1a73f7?w=800&q=80",
    heroImage: "https://images.unsplash.com/photo-1602028915047-37269d1a73f7?w=1920&q=80",
  },
  {
    id: "new",
    name: "New Arrivals",
    slug: "new-arrivals",
    description: "The latest additions to our collection",
    image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80",
    heroImage: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1920&q=80",
  },
  {
    id: "gifts",
    name: "Curated Gifts",
    slug: "gifts",
    description: "Thoughtfully selected pieces for giving",
    image: "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=800&q=80",
    heroImage: "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=1920&q=80",
  },
];

export const products: Product[] = [
  // Lighting
  {
    id: "arc-pendant",
    name: "Arc Pendant Light",
    slug: "arc-pendant-light",
    collection: "lighting",
    price: 703000,
    stock: 4,
    description: "A graceful arc of hand-bent brass and linen",
    longDescription: "The Arc Pendant embodies the quiet elegance of Scandinavian design. Each piece is hand-bent by our workshop artisans, creating subtle variations that make every light unique. The natural linen shade diffuses light softly, casting a warm glow that transforms any space into a sanctuary.",
    materials: "Solid brass, natural Belgian linen",
    dimensions: "45cm diameter × 30cm height",
    images: [
      "https://images.unsplash.com/photo-1524484485831-a92ffc0de03f?w=800&q=80",
      "https://images.unsplash.com/photo-1540932239986-30128078f3c5?w=800&q=80",
    ],
    featured: true,
  },
  {
    id: "orb-table-lamp",
    name: "Orb Table Lamp",
    slug: "orb-table-lamp",
    collection: "lighting",
    price: 428000,
    stock: 6,
    salePercent: 20,
    description: "Mouth-blown glass meets sculptural bronze",
    longDescription: "Our Orb Table Lamp pairs the organic beauty of mouth-blown glass with a solid bronze base. The glass sphere captures and refracts light, while the weighted base provides perfect balance. A statement piece that works as beautifully switched off as it does illuminated.",
    materials: "Mouth-blown glass, solid bronze",
    dimensions: "25cm diameter × 40cm height",
    images: [
      "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=800&q=80",
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&q=80",
    ],
    new: true,
  },
  // Ceramics
  {
    id: "vessel-collection",
    name: "Large Sculptural Vessel",
    slug: "large-sculptural-vessel",
    collection: "ceramics",
    price: 464000,
    stock: 3,
    description: "Hand-thrown stoneware with natural ash glaze",
    longDescription: "Each vessel in this collection is hand-thrown on the wheel and fired in our wood-burning kiln. The natural ash glaze creates unrepeatable patterns—from soft dove grey to deep iron brown. These vessels are meant to be touched, to show the maker's hand in every curve.",
    materials: "High-fire stoneware, natural ash glaze",
    dimensions: "35cm height × 22cm diameter",
    images: [
      "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&q=80",
      "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=800&q=80",
    ],
    featured: true,
  },
  {
    id: "serving-bowl",
    name: "Everyday Serving Bowl",
    slug: "everyday-serving-bowl",
    collection: "ceramics",
    price: 210000,
    stock: 8,
    description: "Simple forms for daily rituals",
    longDescription: "The Everyday Bowl is designed for the rituals that anchor our days—morning fruit, evening salads, gathered bread. Its generous proportions and gentle curve invite gathering around the table. Each bowl is glazed in our signature cream, revealing flecks of iron from the clay body.",
    materials: "Stoneware, food-safe glaze",
    dimensions: "28cm diameter × 10cm height",
    images: [
      "https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=800&q=80",
      "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&q=80",
    ],
  },
  // Furniture
  {
    id: "oak-dining-table",
    shippingExtra: 58000, // heavy item: extra shipping per piece, in naira
    name: "Harvest Dining Table",
    slug: "harvest-dining-table",
    collection: "furniture",
    price: 4132500,
    stock: 2,
    description: "Solid oak crafted for generations of gathering",
    longDescription: "The Harvest Table is built to become the heart of your home. Crafted from single-slab white oak, its live edges preserve the natural character of the wood. Traditional mortise-and-tenon joinery ensures this table will be passed down through generations. Each table is unique, bearing the grain patterns and subtle color variations that only solid wood can offer.",
    materials: "Solid white oak, natural oil finish",
    dimensions: "220cm length × 95cm width × 76cm height",
    images: [
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
      "https://images.unsplash.com/photo-1506439773649-6e0eb8cfb237?w=800&q=80",
    ],
    featured: true,
  },
  {
    id: "woven-lounge-chair",
    name: "Woven Lounge Chair",
    slug: "woven-lounge-chair",
    collection: "furniture",
    price: 2102500,
    stock: 1,
    description: "Danish paper cord meets sculptural walnut",
    longDescription: "Our Lounge Chair reimagines the classic Danish cord technique for contemporary comfort. The seat and back are hand-woven with natural paper cord over a sculptural walnut frame. The result is a chair that's as beautiful from behind as from the front—a piece that commands attention from every angle.",
    materials: "Solid walnut, natural paper cord",
    dimensions: "75cm width × 80cm depth × 85cm height",
    images: [
      "https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?w=800&q=80",
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
    ],
    new: true,
  },
  // Textiles
  {
    id: "linen-throw",
    name: "Heritage Linen Throw",
    slug: "heritage-linen-throw",
    collection: "textiles",
    price: 283000,
    stock: 5,
    description: "Stonewashed Belgian linen in natural tones",
    longDescription: "Woven from Belgian flax and stonewashed for softness, our Heritage Throw brings effortless warmth to any room. The natural fiber breathes with the seasons—cool in summer, warming in winter. With each wash, the linen grows softer, developing a gentle drape that improves with time.",
    materials: "100% Belgian linen",
    dimensions: "180cm × 140cm",
    images: [
      "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=800&q=80",
      "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&q=80",
    ],
  },
  {
    id: "wool-cushion",
    name: "Hand-Felted Wool Cushion",
    slug: "hand-felted-wool-cushion",
    collection: "textiles",
    price: 239000,
    stock: 7,
    description: "Artisan-made using traditional felting techniques",
    longDescription: "Each cushion begins as raw wool, carefully felted by hand using techniques passed down through generations. The resulting textile is dense yet soft, with a depth of texture that cannot be replicated by machine. Available in a palette of natural earth tones.",
    materials: "100% New Zealand wool, linen back",
    dimensions: "50cm × 50cm",
    images: [
      "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&q=80",
      "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=800&q=80",
    ],
  },
  // Objects & Vases
  {
    id: "sculptural-vase",
    name: "Sculptural Bud Vase",
    slug: "sculptural-bud-vase",
    collection: "objects",
    price: 123000,
    stock: 12,
    description: "Minimalist form for a single stem",
    longDescription: "The Bud Vase celebrates restraint—one stem, one bloom, one moment of beauty. Hand-thrown from local clay and finished with our matte white glaze, its gentle curves create elegant shadows that shift with the day's light. Perfect alone or grouped in threes.",
    materials: "Stoneware, matte white glaze",
    dimensions: "15cm height × 6cm diameter",
    images: [
      "https://images.unsplash.com/photo-1578500494198-246f612d3b3d?w=800&q=80",
      "https://images.unsplash.com/photo-1603006905003-be475563bc59?w=800&q=80",
    ],
  },
  {
    id: "brass-candleholder",
    name: "Forge Candleholder Set",
    slug: "forge-candleholder-set",
    collection: "objects",
    price: 355000,
    stock: 3,
    description: "Hand-forged brass in three graduating heights",
    longDescription: "Our Forge Candleholders are shaped by fire, each one hand-forged from solid brass rod. The set of three graduating heights creates a sculptural tableau, their surfaces bearing the subtle marks of the blacksmith's hammer. Over time, the brass develops a rich patina that deepens their beauty.",
    materials: "Solid forged brass",
    dimensions: "15cm, 20cm, 25cm heights",
    images: [
      "https://images.unsplash.com/photo-1603006905003-be475563bc59?w=800&q=80",
      "https://images.unsplash.com/photo-1578500494198-246f612d3b3d?w=800&q=80",
    ],
    featured: true,
  },
  // Seasonal
  {
    id: "winter-candle",
    name: "Winter Hearth Candle",
    slug: "winter-hearth-candle",
    collection: "seasonal",
    price: 94000,
    stock: 15,
    description: "Notes of cedar, smoke, and dried herbs",
    longDescription: "Our Winter Hearth Candle captures the essence of the coldest months—the quiet of snow-covered mornings and the warmth of a well-tended fire. Hand-poured from natural soy wax and housed in our signature reusable stoneware vessel.",
    materials: "Natural soy wax, cotton wick, stoneware vessel",
    dimensions: "80 hour burn time",
    images: [
      "https://images.unsplash.com/photo-1602028915047-37269d1a73f7?w=800&q=80",
      "https://images.unsplash.com/photo-1603006905003-be475563bc59?w=800&q=80",
    ],
  },
  // New Arrivals
  {
    id: "marble-tray",
    name: "Honed Marble Tray",
    slug: "honed-marble-tray",
    collection: "new",
    price: 254000,
    stock: 6,
    description: "Natural stone for everyday beauty",
    longDescription: "Cut from a single block of Carrara marble and honed to a soft matte finish, this tray elevates everyday objects into a curated vignette. Its natural veining ensures each tray is one of a kind. Use it to corral bathroom essentials, display treasured objects, or serve aperitifs.",
    materials: "Carrara marble",
    dimensions: "30cm × 20cm × 2cm",
    images: [
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80",
      "https://images.unsplash.com/photo-1578500494198-246f612d3b3d?w=800&q=80",
    ],
    new: true,
  },
  // Gifts
  {
    id: "gift-box",
    name: "Curated Gift Box",
    slug: "curated-gift-box",
    collection: "gifts",
    price: 326000,
    stock: 4,
    description: "A thoughtful selection of our favorite pieces",
    longDescription: "Our Curated Gift Box brings together a selection of our most-loved small pieces: a bud vase, a hand-poured candle, and a set of linen napkins. Presented in a reusable wooden box lined with tissue paper, it's a gift that speaks of intention and care.",
    materials: "Stoneware, soy candle, linen, wooden box",
    images: [
      "https://images.unsplash.com/photo-1549488344-1f9b8d2bd1f3?w=800&q=80",
      "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=800&q=80",
    ],
  },
  // ---- Extra sample products (sold-out and sale examples) ----
  {
    id: "rattan-accent-chair",
    name: "Rattan Accent Chair",
    slug: "rattan-accent-chair",
    collection: "furniture",
    price: 928000,
    stock: 0, // sold out — shows "Not available"
    description: "Hand-woven rattan on a solid oak frame",
    longDescription: "A light, airy accent chair woven by hand from natural rattan over a solid oak frame. Perfect for a reading corner or bedroom.",
    materials: "Natural rattan, solid oak",
    dimensions: "62cm × 70cm × 78cm",
    images: [
      "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=800&q=80",
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80",
    ],
  },
  {
    id: "velvet-dining-chair",
    name: "Velvet Dining Chair",
    slug: "velvet-dining-chair",
    collection: "furniture",
    price: 551000,
    stock: 2, // only 2 left — the bag won't allow more
    salePercent: 25, // 25% off
    description: "Soft velvet seat with brushed brass legs",
    longDescription: "Deep, soft velvet upholstery on a curved seat, raised on slim brushed-brass legs. Comfortable for long dinners.",
    materials: "Cotton velvet, brushed brass",
    dimensions: "50cm × 55cm × 82cm",
    images: [
      "https://images.unsplash.com/photo-1592078615290-033ee584e267?w=800&q=80",
      "https://images.unsplash.com/photo-1503602642458-232111445657?w=800&q=80",
    ],
    new: true,
  },
  {
    id: "jute-floor-cushion",
    name: "Jute Floor Cushion",
    slug: "jute-floor-cushion",
    collection: "textiles",
    price: 129000,
    stock: 1,
    salePercent: 10,
    description: "Chunky braided jute, filled with natural kapok",
    longDescription: "A generous floor cushion braided from natural jute and filled with soft kapok fibre.",
    materials: "Jute, kapok",
    dimensions: "60cm diameter × 15cm",
    images: [
      "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&q=80",
    ],
  },
];

export const getProductsByCollection = (collectionSlug: string): Product[] => {
  return products.filter((product) => product.collection === collectionSlug);
};

export const getFeaturedProducts = (): Product[] => {
  return products.filter((product) => product.featured);
};

export const getNewProducts = (): Product[] => {
  return products.filter((product) => product.new);
};

export const getProductBySlug = (slug: string): Product | undefined => {
  return products.find((product) => product.slug === slug);
};

export const getCollectionBySlug = (slug: string): Collection | undefined => {
  return collections.find((collection) => collection.slug === slug);
};

export const getRelatedProducts = (productId: string, limit = 4): Product[] => {
  const product = products.find((p) => p.id === productId);
  if (!product) return [];
  
  return products
    .filter((p) => p.collection === product.collection && p.id !== productId)
    .slice(0, limit);
};
