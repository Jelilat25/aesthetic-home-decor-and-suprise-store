/** Reject the whole bag when a quantity has disappeared; never quietly
 * remove a sold-out item or reduce the customer's requested quantity. */
export function checkoutStockChanged(
  items: {product: {id: string}; quantity: number}[],
  remaining: (id: string) => number,
): boolean {
  return items.some(item => item.quantity > remaining(item.product.id));
}