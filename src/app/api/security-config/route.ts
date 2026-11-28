import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const turnstileRequired = process.env.TURNSTILE_REQUIRED === "true";
  const configuredKey =
    process.env.TURNSTILE_SITE_KEY || process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

  return NextResponse.json(
    {
      turnstileRequired,
      turnstileSiteKey: turnstileRequired ? configuredKey : "",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
