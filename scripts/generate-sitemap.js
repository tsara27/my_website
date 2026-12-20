// Generates public/sitemap.xml. Runs automatically before `npm run build`.
// Set SITE_URL (e.g. in Netlify env vars) to your real domain.
const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");

const SITE_URL = (process.env.SITE_URL || process.env.URL || "https://example.com").replace(/\/$/, "");
const root = path.join(__dirname, "..");

// Keep in sync with Disallow rules in public/robots.txt
const EXCLUDED_APPS = ["tsara-training-plan", "tsara-hybrid-plan", "tsara-vigor", "run-it", "upa-tilawah"];

const urls = [{ loc: "/" }, { loc: "/blog" }, { loc: "/resume" }];

const postsDir = path.join(root, "_posts");
for (const file of fs.readdirSync(postsDir).filter((f) => f.endsWith(".md"))) {
  const { data } = matter(fs.readFileSync(path.join(postsDir, file), "utf8"));
  const slug = data.slug || file.replace(/\.md$/, "");
  const d = data.date ? new Date(data.date) : null;
  urls.push({ loc: `/blog/${slug}`, lastmod: d && !isNaN(d) ? [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-") : undefined });
}

const appsDir = path.join(root, "public", "apps");
for (const app of fs.readdirSync(appsDir, { withFileTypes: true })) {
  if (!app.isDirectory() || EXCLUDED_APPS.includes(app.name)) continue;
  if (fs.existsSync(path.join(appsDir, app.name, "index.html"))) urls.push({ loc: `/apps/${app.name}` });
}

const xml =
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls
    .map((u) => `  <url>\n    <loc>${SITE_URL}${u.loc}</loc>\n${u.lastmod ? `    <lastmod>${u.lastmod}</lastmod>\n` : ""}  </url>`)
    .join("\n") +
  `\n</urlset>\n`;

fs.writeFileSync(path.join(root, "public", "sitemap.xml"), xml);
// Keep the Sitemap line in robots.txt pointing at the same domain
const robotsPath = path.join(root, "public", "robots.txt");
const robots = fs.readFileSync(robotsPath, "utf8").replace(/^#?\s*Sitemap:.*\n?/m, "").trimEnd();
fs.writeFileSync(robotsPath, `${robots}\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

console.log(`sitemap.xml: ${urls.length} urls for ${SITE_URL}`);
