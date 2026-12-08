import { NextResponse } from "next/server";
import { clearSession } from "@/server/session";

export async function GET(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return new NextResponse("Cross-site request blocked", { status: 403 });
  }
  await clearSession();
  return NextResponse.redirect(new URL("/login", request.url));
}
