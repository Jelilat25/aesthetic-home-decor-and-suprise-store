/* ============================================================
 * SHIPPING SETTINGS — edit this file to change delivery fees.
 * ============================================================
 *
 * 1) contactForAllShipping
 *    true  = every order shows "We will contact you for the shipping fee"
 *            and NO shipping is added to the total (e.g. rider quotes).
 *    false = use the state prices below.
 *
 * 2) freeShippingOver
 *    Orders whose items total this amount or more ship free inside Nigeria.
 *    Set to 0 to turn free shipping off.
 *
 * 3) statePrices
 *    Delivery fee for each Nigerian state. Change only the number.
 *    Write "contact" instead of a number to show "We will contact you"
 *    for that state.
 *
 * 4) Heavy or large products: add a line `shippingExtra: 40,` to that
 *    product in src/data/products.ts. It is added on top of the state fee
 *    for every piece ordered (2 sofas = 2 × 40).
 *
 * Orders from outside Nigeria ALWAYS show "We will contact you for the
 * shipping fee" after confirmation — nothing is added to their total.
 */

export const shippingSettings = {
  contactForAllShipping: false,
  freeShippingOver: 500,
  contactMessage: "We will contact you for the shipping fee after confirmation.",
};

export const statePrices: Record<string, number | "contact"> = {
  "Abia": 30, "Adamawa": 35, "Akwa Ibom": 30, "Anambra": 30, "Bauchi": 35,
  "Bayelsa": 35, "Benue": 30, "Borno": 40, "Cross River": 30, "Delta": 30,
  "Ebonyi": 30, "Edo": 25, "Ekiti": 20, "Enugu": 30, "FCT Abuja": 25,
  "Gombe": 35, "Imo": 30, "Jigawa": 40, "Kaduna": 30, "Kano": 35,
  "Katsina": 40, "Kebbi": 40, "Kogi": 25, "Kwara": 20, "Lagos": 10,
  "Nasarawa": 30, "Niger": 30, "Ogun": 15, "Ondo": 20, "Osun": 20,
  "Oyo": 15, "Plateau": 30, "Rivers": 30, "Sokoto": 40, "Taraba": 40,
  "Yobe": 40, "Zamfara": 40,
};
