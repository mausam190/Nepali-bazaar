import { protectAdmin } from "@/lib/admin-middleware";
export const middleware = protectAdmin;
export const config = { matcher: ["/admin/:path*"] };
