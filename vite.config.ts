import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { readFileSync, writeFileSync } from "fs";
import { componentTagger } from "lovable-tagger";
import type { Plugin } from "vite";
import { products } from "./src/data/products";
import { addSitemapToRobots, createSitemap } from "./src/lib/discovery";

/**
 * Creates sitemap.xml during the GitHub Pages build and adds its address to
 * robots.txt. SITE_URL is supplied automatically by .github/workflows/deploy.yml.
 * New product pages are included automatically from src/data/products.ts.
 */
const searchDiscoveryFiles = (): Plugin => {
  let outputDirectory = "dist";

  return {
    name: "search-discovery-files",
    configResolved(config) {
      outputDirectory = config.build.outDir;
    },
    closeBundle() {
      const siteUrl = process.env.SITE_URL?.replace(/\/+$/, "");
      if (!siteUrl) return;

      const publicPaths = [
        "/",
        "/products",
        "/about",
        ...products.map((product) => `/product/${product.slug}`),
      ];

      writeFileSync(path.resolve(outputDirectory, "sitemap.xml"), createSitemap(siteUrl, publicPaths));

      const robotsPath = path.resolve(outputDirectory, "robots.txt");
      const robots = readFileSync(robotsPath, "utf8");
      writeFileSync(robotsPath, addSitemapToRobots(robots, siteUrl));
    },
  };
};

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  // On GitHub Pages the site lives at /<repo-name>/ — the deploy workflow sets BASE_PATH.
  base: process.env.BASE_PATH || "/",
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), searchDiscoveryFiles(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
