import "server-only";
import { headers } from "next/headers";

/** Block cross-site mutations. A missing Sec-Fetch-Site header is allowed. */
export async function assertSameOrigin(): Promise<void> {
  const site = (await headers()).get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    throw new Error("Cross-site request blocked.");
  }
}
