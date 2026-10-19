import { MAX_CART_ITEMS, MAX_QUANTITY, UUID_PATTERN, type CartItem } from "./cart";

export type CustomerDetails = { name: string; phone: string; address: string; district: string };
export type CheckoutInput = { requestId: string; customer: CustomerDetails; items: CartItem[] };
export type CheckoutErrors = Partial<Record<keyof CustomerDetails | "cart", string>>;
type Validation = { ok: true; value: CheckoutInput } | { ok: false; errors: CheckoutErrors };

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function validateCheckout(value: unknown): Validation {
  const input = record(value);
  const customer = record(input.customer);
  const errors: CheckoutErrors = {};
  const normalized = { name: "", phone: "", address: "", district: "" };
  for (const [field, min, max] of [["name", 2, 100], ["address", 5, 500], ["district", 2, 80]] as const) {
    const text = typeof customer[field] === "string" ? customer[field].trim() : "";
    normalized[field] = text;
    if (text.length < min || text.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)) {
      errors[field] = `Enter ${field === "name" ? "your full name" : `your ${field}`} (${min}–${max} characters).`;
    }
  }
  const phone = typeof customer.phone === "string" ? customer.phone.trim().replace(/[\s-]/g, "").replace(/^\+977/, "") : "";
  normalized.phone = phone;
  if (!/^9[0-9]{9}$/.test(phone)) errors.phone = "Enter a 10-digit Nepal mobile number starting with 9.";

  const items: CartItem[] = [];
  const seen = new Set<string>();
  if (!Array.isArray(input.items) || input.items.length < 1 || input.items.length > MAX_CART_ITEMS) {
    errors.cart = "Your cart must contain between 1 and 50 different products.";
  } else {
    for (const raw of input.items) {
      const item = record(raw);
      if (typeof item.productId !== "string" || !UUID_PATTERN.test(item.productId) || typeof item.quantity !== "number" || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QUANTITY) {
        errors.cart = "Check your cart quantities. Each quantity must be a whole number from 1 to 99.";
        break;
      }
      const productId = item.productId.toLowerCase();
      if (seen.has(productId)) { errors.cart = "A product appears more than once. Update your cart and try again."; break; }
      seen.add(productId);
      // Deliberately discard browser-supplied prices, totals, names, and user IDs.
      items.push({ productId, quantity: item.quantity });
    }
  }
  const requestId = typeof input.requestId === "string" ? input.requestId.toLowerCase() : "";
  if (!UUID_PATTERN.test(requestId)) errors.cart = "Reload checkout and try again.";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { requestId, customer: normalized, items } };
}
