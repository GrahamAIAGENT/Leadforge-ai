import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isNoBackendDemo } from "@/lib/dev/testMode";

export async function middleware(request: NextRequest) {
  if (isNoBackendDemo()) {
    return NextResponse.next();
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) {
    return NextResponse.next();
  }

  try {
    let supabaseResponse = NextResponse.next({ request });

    const supabase = createServerClient(url, anon, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user && request.nextUrl.pathname.startsWith("/dashboard")) {
      const redirect = request.nextUrl.clone();
      redirect.pathname = "/";
      redirect.searchParams.set("redirect", "/dashboard");
      return NextResponse.redirect(redirect);
    }

    return supabaseResponse;
  } catch (err) {
    console.error("middleware auth error:", err);
    return NextResponse.next();
  }
}

/** Include exact `/dashboard` — some matcher variants only match nested paths. */
export const config = {
  matcher: ["/dashboard", "/dashboard/:path*"],
};
