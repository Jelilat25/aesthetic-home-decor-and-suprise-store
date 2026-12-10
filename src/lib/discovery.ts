const escapeXml = (value: string) => value
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&apos;");

/** Builds absolute sitemap URLs from the final public GitHub Pages address. */
export const createSitemap = (siteUrl: string, paths: string[]) => {
  const root = siteUrl.replace(/\/+$/, "");
  const urls = paths.map((path) => {
    const location = `${root}${path === "/" ? "/" : path}`;
    return `  <url><loc>${escapeXml(location)}</loc></url>`;
  }).join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
};

/** Adds one absolute sitemap pointer without duplicating it on later builds. */
export const addSitemapToRobots = (robots: string, siteUrl: string) => {
  const root = siteUrl.replace(/\/+$/, "");
  const withoutOldDirective = robots
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("Sitemap:"))
    .join("\n")
    .trimEnd();

  return `${withoutOldDirective}\n\n# Helps search engines discover every public page.\nSitemap: ${root}/sitemap.xml\n`;
};
