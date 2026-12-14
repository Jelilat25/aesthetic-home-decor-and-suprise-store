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
 * 4) Heavy or large products: add a line `shippingExtra: 58000,` to that
 *    product in src/data/products.ts. It is added on top of the state fee
 *    for every piece ordered (2 sofas = 2 × 58000).
 *
 * Orders from outside Nigeria ALWAYS show "We will contact you for the
 * shipping fee" after confirmation — nothing is added to their total.
 */

export const shippingSettings = {
  contactForAllShipping: false,
  freeShippingOver: 725000,
  contactMessage: "We will contact you for the shipping fee after confirmation.",
};

export const statePrices: Record<string, number | "contact"> = {
  "Abia": 43500, "Adamawa": 51000, "Akwa Ibom": 43500, "Anambra": 43500, "Bauchi": 51000,
  "Bayelsa": 51000, "Benue": 43500, "Borno": 58000, "Cross River": 43500, "Delta": 43500,
  "Ebonyi": 43500, "Edo": 36000, "Ekiti": 29000, "Enugu": 43500, "FCT Abuja": 36000,
  "Gombe": 51000, "Imo": 43500, "Jigawa": 58000, "Kaduna": 43500, "Kano": 51000,
  "Katsina": 58000, "Kebbi": 58000, "Kogi": 36000, "Kwara": 29000, "Lagos": 14500,
  "Nasarawa": 43500, "Niger": 43500, "Ogun": 22000, "Ondo": 29000, "Osun": 29000,
  "Oyo": 22000, "Plateau": 43500, "Rivers": 43500, "Sokoto": 58000, "Taraba": 58000,
  "Yobe": 58000, "Zamfara": 58000,
};
