import { describe, expect, it } from "vitest";
import { DESCRIPTION, FAQ, TITLE, structuredData } from "./content";

describe("landing content", () => {
  it("fits what search results show in full", () => {
    expect(TITLE.length).toBeLessThanOrEqual(60);
    expect(DESCRIPTION.length).toBeGreaterThanOrEqual(110);
    expect(DESCRIPTION.length).toBeLessThanOrEqual(160);
  });

  it("asks each question once, with an answer", () => {
    expect(new Set(FAQ.map((f) => f.question)).size).toBe(FAQ.length);
    for (const f of FAQ) {
      expect(f.question.endsWith("?")).toBe(true);
      expect(f.answer.length).toBeGreaterThan(20);
    }
  });

  it("describes a free web app at the site's address", () => {
    const data = structuredData("https://pg-manage-easy.vercel.app");
    expect(data).toMatchObject({ "@type": "WebApplication", url: "https://pg-manage-easy.vercel.app/", offers: { price: "0", priceCurrency: "INR" } });
  });
});
