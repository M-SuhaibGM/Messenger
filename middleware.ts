import { NextRequest, NextResponse } from "next/server"
import { SESSION_COOKIE } from "@/lib/tokenStore"

/**
 * Fast gate for signed-out visitors. The real session lives in localStorage + the backend JWT, so this
 * only checks the hint cookie set by tokenStore. It is not a security boundary: the backend verifies every request.
 */
export function middleware(req: NextRequest) {
    if (req.cookies.has(SESSION_COOKIE)) return NextResponse.next()
    return NextResponse.redirect(new URL("/", req.url))
}

export const config = {
    matcher: ["/conversations/:path*", "/groups/:path*", "/users/:path*", "/invite/:path*", "/profile/:path*", "/settings/:path*"],
}
