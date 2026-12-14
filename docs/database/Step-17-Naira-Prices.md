# Separate shop — Step 17: prices in naira

Your shop now sells in naira. Rate used: **1 dollar = ₦1,450**, each price and shipping fee rounded to the nearest ₦500. Stock, accounts, sale percentages and past orders are not changed; orders already placed stay recorded in dollars.

Do all three parts together, in this order. Until all three are done, do not place test orders.

## 1. Run the SQL file

1. Open **17-naira-prices.sql** and copy the whole file.
2. In your separate project's SQL Editor, paste it into a new query and run it once.
3. Expect one row: `products_in_naira = 16`, `products_still_in_dollars = 0`, `linen_throw_price_ok = true`, `browser_blocked_ok = true`.
4. If it says "Naira prices are already installed", stop — nothing was changed.

## 2. Replace both functions

1. Open **place-order**, replace **all** its code with all of **place-order-naira.ts**, and deploy.
2. Open **shop-order-history**, replace **all** its code with all of **shop-order-history-naira.ts**, and deploy.

Your secrets (`BREVO_API_KEY`, `SHOP_ORDERS_ENABLED`) stay as they are.

## 3. Check one order

Place one small test order on your live site and confirm the same naira total appears in four places: the checkout page, your Formspree email, the customer's Brevo email, and the order under Account.

Example: one Heritage Linen Throw to Ekiti = ₦283,000 + ₦29,000 shipping = **₦312,000**.

## New prices

| Product | Naira |
|---|---|
| Arc Pendant Light | 703,000 |
| Orb Table Lamp (20% off) | 428,000 |
| Large Sculptural Vessel | 464,000 |
| Everyday Serving Bowl | 210,000 |
| Harvest Dining Table | 4,132,500 |
| Woven Lounge Chair | 2,102,500 |
| Heritage Linen Throw | 283,000 |
| Hand-Felted Wool Cushion | 239,000 |
| Sculptural Bud Vase | 123,000 |
| Forge Candleholder Set | 355,000 |
| Winter Hearth Candle | 94,000 |
| Honed Marble Tray | 254,000 |
| Curated Gift Box | 326,000 |
| Rattan Accent Chair | 928,000 |
| Velvet Dining Chair (25% off) | 551,000 |
| Jute Floor Cushion (10% off) | 129,000 |

Shipping: Lagos ₦14,500; Ogun and Oyo ₦22,000; Ekiti, Kwara, Ondo and Osun ₦29,000; Edo, FCT Abuja and Kogi ₦36,000; most other states ₦43,500; far northern states ₦51,000–₦58,000. Dining table extra ₦58,000 per table. Free shipping in Nigeria from ₦725,000.

## Changing a price later

There is **one price**: the one in your database. The website reads it and checkout charges it. To change it, run this in the SQL Editor with the product's ID and the new naira price (the `* 100` stays):

```sql
update public.products set price_minor = 300000 * 100 where id = 'linen-throw';
```

To put a product on sale or end a sale: `update public.products set sale_percent = 15 where id = 'linen-throw';` (0 ends it).

The website shows the new price the next time a page is opened. Once the admin dashboard is built you will change prices there instead.
