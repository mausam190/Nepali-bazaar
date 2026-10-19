export const CART_STORAGE_KEY = "nepal-bazaar-cart-v1";
export const CHECKOUT_ATTEMPT_KEY = "nepal-bazaar-checkout-v1";
export const MAX_QUANTITY = 99;
export const MAX_CART_ITEMS = 50;
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type CartItem = { productId: string; quantity: number };
export type CartProduct = {
  id: string; name: string; slug: string; price_npr: number;
  stock: number; image_url: string | null;
};

// Persist identifiers and quantities only. Prices always come from the catalog.
export function readStoredCart(value: string | null): CartItem[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || !("version" in parsed) || parsed.version !== 1 || !("items" in parsed) || !Array.isArray(parsed.items)) return [];
    const items: CartItem[] = [];
    const seen = new Set<string>();
    for (const item of parsed.items) {
      if (!item || typeof item !== "object" || typeof item.productId !== "string" || !UUID_PATTERN.test(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QUANTITY) continue;
      const productId = item.productId.toLowerCase();
      if (!seen.has(productId) && items.length < MAX_CART_ITEMS) {
        items.push({ productId, quantity: item.quantity });
        seen.add(productId);
      }
    }
    return items;
  } catch { return []; }
}

export function getCartDetails(items: CartItem[], products: CartProduct[]) {
  const catalog = new Map(products.map((product) => [product.id, product]));
  const lines = items.map((item) => ({ ...item, product: catalog.get(item.productId) }));
  const total = lines.reduce((sum, line) => sum + (line.product?.price_npr ?? 0) * line.quantity, 0);
  const unavailable = lines.some((line) => !line.product || line.product.stock < line.quantity);
  return { lines, total, unavailable };
}
