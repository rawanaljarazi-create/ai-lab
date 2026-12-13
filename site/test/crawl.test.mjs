import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const origin = "https://ai-lab-zeta-lyart.vercel.app";

const publicPages = [
  ["site/index.html", "/", "WebSite"],
  ["site/v1/index.html", "/v1/", null],
  ["site/v2/index.html", "/v2/", null],
  ["site/ios16/index.html", "/ios16/", null],
  ["site/shellbox/index.html", "/shellbox/", null],
  ["site/vesper/index.html", "/vesper/", "SoftwareApplication"],
  ["site/vesper/features/index.html", "/vesper/features/", null],
  ["site/vesper/download/index.html", "/vesper/download/", null],
  ["site/vesper/install/index.html", "/vesper/install/", null],
  ["site/vesper/changelog/index.html", "/vesper/changelog/", null],
  ["aetherwell/index.html", "/aetherwell/", "WebApplication"],
  ["squishy/index.html", "/squishy/", "WebApplication"],
  ["flappy/index.html", "/flappy/", "WebApplication"],
  ["beats/index.html", "/beats/", "WebApplication"],
  ["pixel/index.html", "/pixel/", "WebApplication"],
  ["physics/index.html", "/physics/", "WebApplication"],
  ["typing/index.html", "/typing/", "WebApplication"],
  ["procursus/index.html", "/procursus/", "WebApplication"],
];

const canvasPages = [
  "aetherwell/index.html",
  "squishy/index.html",
  "flappy/index.html",
  "pixel/index.html",
  "physics/index.html",
  "procursus/index.html",
];

function read(path) {
  return readFileSync(join(root, path), "utf8");
}

function absolute(path) {
  return path === "/" ? `${origin}/` : `${origin}${path}`;
}

function meta(html, name) {
  const match = html.match(new RegExp(`<meta[^>]*name="${name}"[^>]*content="([^"]*)"`, "i"));
  assert.ok(match, `missing meta ${name}`);
  return match[1];
}

function property(html, name) {
  const match = html.match(new RegExp(`<meta[^>]*property="${name}"[^>]*content="([^"]*)"`, "i"));
  assert.ok(match, `missing ${name}`);
  return match[1];
}

function htmlFiles(dir, found = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) htmlFiles(path, found);
    else if (entry.name.endsWith(".html")) found.push(relative(root, path));
  }
  return found;
}

test("robots.txt allows crawlers, hides placebo, and names the sitemap", () => {
  const robots = read("site/robots.txt");
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.match(robots, /^Disallow: \/placebo$/m);
  assert.match(robots, /^Disallow: \/placebo\/$/m);
  assert.match(robots, /^Sitemap: https:\/\/ai-lab-zeta-lyart\.vercel\.app\/sitemap\.xml$/m);
  assert.doesNotMatch(robots, /noindex/i);
});

test("sitemap lists every public page and leaves placebo out", () => {
  const sitemap = read("site/sitemap.xml");
  const parsed = spawnSync("python3", ["-c", "import xml.etree.ElementTree as ET,sys; ET.parse(sys.argv[1])", join(root, "site/sitemap.xml")]);
  assert.equal(parsed.status, 0, parsed.stderr.toString());
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const expected = publicPages.map(([, path]) => absolute(path)).sort();
  assert.deepEqual([...locs].sort(), expected);
  assert.equal(new Set(locs).size, locs.length);
  assert.ok(locs.every((loc) => loc.startsWith(`${origin}/`)));
  assert.doesNotMatch(sitemap, /placebo/i);
  assert.doesNotMatch(sitemap, /noindex/i);
});

test("every public html page is in the sitemap set", () => {
  const listed = new Set(publicPages.map(([file]) => file));
  const files = htmlFiles(root);
  assert.ok(files.includes("placebo/index.html"));
  for (const file of files) {
    if (file === "placebo/index.html") continue;
    assert.ok(listed.has(file), file);
  }
});

test("public pages expose search metadata and stay indexable", () => {
  for (const [file, path, schemaType] of publicPages) {
    const html = read(file);
    const url = absolute(path);
    const description = meta(html, "description");
    assert.ok(description.length > 40, file);
    assert.match(html, /<html lang="en">/, file);
    assert.match(html, /<title>[^<]*ai-lab[^<]*<\/title>/, file);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, file);
    assert.equal(html.match(/<link rel="canonical" href="([^"]+)"/)?.[1], url, file);
    assert.equal(property(html, "og:title"), html.match(/<title>([^<]*)<\/title>/)[1], file);
    assert.equal(property(html, "og:description"), description, file);
    assert.equal(property(html, "og:type"), "website", file);
    assert.equal(property(html, "og:url"), url, file);
    assert.equal(property(html, "og:site_name"), "ai-lab", file);
    assert.equal(meta(html, "twitter:card"), "summary", file);
    assert.equal(meta(html, "twitter:title"), html.match(/<title>([^<]*)<\/title>/)[1], file);
    assert.equal(meta(html, "twitter:description"), description, file);
    assert.doesNotMatch(html, /noindex|nofollow|X-Robots-Tag/i, file);
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    if (schemaType) {
      assert.equal(blocks.length, 1, file);
      const data = JSON.parse(blocks[0][1]);
      assert.equal(data["@context"], "https://schema.org", file);
      assert.equal(data["@type"], schemaType, file);
      assert.equal(data.url, url, file);
      assert.equal(data.description, description, file);
    } else {
      assert.equal(blocks.length, 0, file);
    }
  }
});

test("canvas and script-only demos keep a text fallback", () => {
  for (const file of canvasPages) {
    const html = read(file);
    assert.match(html, /<noscript>[\s\S]*<p>[^<]{40,}<\/p>[\s\S]*<\/noscript>/, file);
  }
  const procursus = read("procursus/src/main.js");
  assert.match(procursus, /<h1>Procursus<\/h1>/);
  assert.equal((read("aetherwell/index.html").match(/<h1[\s>]/g) || []).length, 1);
  assert.match(read("aetherwell/index.html"), /<h2>The well is awake<\/h2>/);
});

test("placebo is hidden from indexing and production headers do not block Googlebot", () => {
  const placebo = read("placebo/index.html");
  assert.match(placebo, /<meta name="robots" content="noindex, nofollow" \/>/);
  assert.doesNotMatch(placebo, /rel="canonical"/);
  const vercel = read("vercel.json");
  assert.doesNotMatch(vercel, /noindex|nofollow|X-Robots-Tag|Googlebot/i);
  assert.match(read("scripts/build-site.mjs"), /cpSync\(join\(root, "site"\), dist/);
  const home = read("site/index.html");
  assert.doesNotMatch(home, /placebo/i);
});
