import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import en from "../../messages/en.json";
import ru from "../../messages/ru.json";
import uz from "../../messages/uz.json";
import zh from "../../messages/zh.json";
import { NODES } from "../../src/lib/orgExplorer";
import { PAGES } from "../../src/lib/pages";

describe("pages that moved into the Accreditation section", () => {
  it("redirect for good and never to another redirect", async () => {
    const redirects = await nextConfig.redirects!();
    const from = redirects.map((r) => r.source.replace("/:locale(uz|ru|en|zh)", ""));
    expect(from).toEqual(expect.arrayContaining(["/schemes", "/certification-body", "/laboratories", "/laboratories/sqa", "/laboratories/s-lab"]));
    for (const r of redirects) {
      expect(r, r.source).toMatchObject({ permanent: true });
      expect(from).not.toContain(r.destination.replace("/:locale", "").replace(/#.*/, ""));
    }
  });

  it("no link on the site leads to an old address", () => {
    const links = [
      ...[uz, ru, en, zh].flatMap((m) => m.about.units.map((u) => u.href)),
      ...Object.values(NODES).flatMap((n) => ("page" in n && n.page ? [n.page] : [])),
      ...PAGES.map((p) => p.href),
    ];
    for (const href of links) expect(href).not.toMatch(/^\/(schemes|certification-body|laboratories)/);
  });
});
