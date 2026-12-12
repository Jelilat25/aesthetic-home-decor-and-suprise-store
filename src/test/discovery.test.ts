import { describe, expect, it } from "vitest";
import { addSitemapToRobots, createSitemap } from "@/lib/discovery";
import { brand } from "@/content/siteContent";

describe("search discovery files", () => {
  it("creates absolute URLs for the homepage and product pages", () => {
    const sitemap = createSitemap("https://jelilat.github.io/decor/", ["/", "/products", "/product/arc-pendant-light"]);

    expect(sitemap).toContain("<loc>https://jelilat.github.io/decor/</loc>");
    expect(sitemap).toContain("<loc>https://jelilat.github.io/decor/products</loc>");
    expect(sitemap).toContain("<loc>https://jelilat.github.io/decor/product/arc-pendant-light</loc>");
  });

  it("adds one absolute sitemap directive to robots.txt", () => {
    const robots = addSitemapToRobots("User-agent: *\nAllow: /\nSitemap: https://old.example/sitemap.xml\n", "https://jelilat.github.io/decor/");

    expect(robots).toContain("Sitemap: https://jelilat.github.io/decor/sitemap.xml");
    expect(robots.match(/Sitemap:/g)).toHaveLength(1);
    expect(robots).not.toContain("old.example");
  });

  it("uses the owner's published address, written once in site content", () => {
    expect(brand.siteUrl).toBe("https://jelilat25.github.io/aesthetic-home-decor-and-suprise-store");
    expect(brand.siteUrl).toMatch(/^https:\/\/[^\s]+[^/]$/);

    const sitemap = createSitemap(brand.siteUrl, ["/", "/about"]);
    expect(sitemap).toContain("<loc>https://jelilat25.github.io/aesthetic-home-decor-and-suprise-store/</loc>");
    expect(sitemap).toContain("<loc>https://jelilat25.github.io/aesthetic-home-decor-and-suprise-store/about</loc>");
  });
});
