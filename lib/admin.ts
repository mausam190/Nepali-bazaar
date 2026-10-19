export const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = typeof ORDER_STATUSES[number];
export const IMAGE_BUCKET = "product-images";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type AdminProduct = {
  id: string; category_id: string; name: string; slug: string; description: string | null;
  price_npr: number; stock: number; image_url: string | null; is_active: boolean;
};
export type ProductValues = Omit<AdminProduct, "id">;
export type ProductErrors = Partial<Record<keyof ProductValues, string>>;
export type AdminResult = { ok: boolean; message?: string; errors?: ProductErrors; id?: string };

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && ORDER_STATUSES.some((status) => status === value);
}

export function validateProduct(input: unknown): { value?: ProductValues; errors: ProductErrors } {
  const raw = input && typeof input === "object" && !Array.isArray(input) ? input as Record<string, unknown> : {};
  const text = (key: string) => typeof raw[key] === "string" ? raw[key].trim() : "";
  const integer = (key: string) => {
    const value = raw[key];
    if (typeof value !== "number" && (typeof value !== "string" || !/^\d+$/.test(value))) return NaN;
    const number = Number(value);
    return Number.isInteger(number) && number >= 0 && number <= 2147483647 ? number : NaN;
  };
  const value: ProductValues = {
    name: text("name"), slug: text("slug"), category_id: text("category_id"),
    description: text("description") || null, price_npr: integer("price_npr"), stock: integer("stock"),
    image_url: text("image_url") || null, is_active: raw.is_active === true,
  };
  const errors: ProductErrors = {};
  if (value.name.length < 2 || value.name.length > 160) errors.name = "Use a product name between 2 and 160 characters.";
  if (value.slug.length > 160 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug)) errors.slug = "Use lowercase letters, numbers and single hyphens.";
  if (!ID_PATTERN.test(value.category_id)) errors.category_id = "Choose a category.";
  if ((value.description?.length ?? 0) > 5000) errors.description = "Keep the description under 5,000 characters.";
  if (!Number.isFinite(value.price_npr)) errors.price_npr = "Enter a whole rupee amount of zero or more.";
  if (!Number.isFinite(value.stock)) errors.stock = "Enter a whole stock quantity of zero or more.";
  if (typeof raw.is_active !== "boolean") errors.is_active = "Choose whether this product is active.";
  if (value.image_url) {
    try {
      const url = new URL(value.image_url);
      if (url.protocol !== "https:" || url.username || url.password || value.image_url.length > 2048) throw new Error();
    } catch { errors.image_url = "Use a valid HTTPS image URL."; }
  }
  return Object.keys(errors).length ? { errors } : { value, errors };
}

export function imageFileError(file: { size: number; type: string }): string | null {
  if (!Object.hasOwn(IMAGE_TYPES, file.type)) return "Choose a JPEG, PNG or WebP image.";
  if (!file.size || file.size > MAX_IMAGE_BYTES) return "Choose an image up to 5 MB.";
  return null;
}
