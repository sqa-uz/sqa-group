import type { Page } from "@playwright/test";

const PICTURE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
/** Stands in for TRIS: the tests never call the state system. */
export async function tris(page: Page, answer: { status: number; json: unknown }) {
  const sent: unknown[] = [];
  const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
  await page.route("https://api.tris.uz/**", async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (req.url().endsWith("/captcha/api/math")) return route.fulfill({ headers, json: { key: `k${sent.length}`, img: PICTURE } });
    sent.push(req.postDataJSON());
    return route.fulfill({ status: answer.status, headers, json: answer.json });
  });
  return sent;
}
