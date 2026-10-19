export type AuthMode = "login" | "signup";
export type AuthFields = { email: string; password: string; fullName: string };
export type AuthErrors = Partial<Record<keyof AuthFields, string>>;

// Explicit destinations avoid open redirects in login and email callbacks.
export function safeAuthDestination(value: unknown): string {
  return typeof value === "string" && ["/", "/account/orders", "/checkout", "/cart", "/admin", "/admin/products", "/admin/orders"].includes(value) ? value : "/account/orders";
}

export function validateAuthFields(mode: AuthMode, fields: AuthFields): AuthErrors {
  const errors: AuthErrors = {};
  if (fields.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) errors.email = "Enter a valid email address.";
  if (!fields.password || fields.password.length > 128 || (mode === "signup" && fields.password.length < 8)) errors.password = mode === "signup" ? "Use a password between 8 and 128 characters." : "Enter your password.";
  if (mode === "signup" && (fields.fullName.trim().length < 2 || fields.fullName.trim().length > 100)) errors.fullName = "Enter your full name (2–100 characters).";
  return errors;
}

export function authErrorMessage(code?: string): string {
  switch (code) {
    case "invalid_credentials": return "The email or password is incorrect.";
    case "email_not_confirmed": return "Confirm your email using the signup email before logging in.";
    case "weak_password": return "Choose a stronger password with letters, numbers and symbols.";
    case "user_already_exists": return "If you already have an account, log in with your email and password.";
    case "email_address_invalid": return "Enter a valid email address.";
    case "email_address_not_authorized": return "Signup email delivery is not configured for this address. Please contact the shop.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit": return "Too many attempts. Please wait a few minutes and try again.";
    case "signup_disabled": return "New accounts are temporarily unavailable.";
    default: return "We could not complete this request. Please try again.";
  }
}

export type CustomerOrder = {
  id: string; status: string; total_npr: number; payment_method: string; created_at: string;
  order_items: { id: string; product_name: string; unit_price_npr: number; quantity: number }[];
};
