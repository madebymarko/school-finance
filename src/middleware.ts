import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(request: NextRequest) {
  const token = await getToken({ req: request, secret: process.env.AUTH_SECRET });
  const { pathname } = request.nextUrl;

  // Allow auth-related pages for unauthenticated users
  if (pathname.startsWith("/login")) {
    if (token) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
  }

  // Redirect unauthenticated users to login
  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Role-based route protection
  const role = token.role as string;

  // Staff accounts are created by admins only
  if (pathname.startsWith("/register") && role !== "SUPER_ADMIN" && role !== "SCHOOL_ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Parent portal - only parents
  if (pathname.startsWith("/parent-portal") && role !== "PARENT") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Admin routes - block parents
  const adminRoutes = ["/students", "/fee-structures", "/invoices", "/payments", "/receipts", "/arrears", "/reports", "/settings"];
  if (adminRoutes.some((r) => pathname.startsWith(r)) && role === "PARENT") {
    return NextResponse.redirect(new URL("/parent-portal", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};
