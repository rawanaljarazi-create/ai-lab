import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  FALLBACK,
  compareVersions,
  formatDate,
  formatSize,
  normalizeRelease,
  parseGitHubRelease,
  presentRelease,
} from "../vesper/release.mjs";

const pages = [
  "index.html",
  "download/index.html",
  "features/index.html",
  "install/index.html",
  "changelog/index.html",
];

const html = Object.fromEntries(
  pages.map((page) => [page, readFileSync(new URL(`../vesper/${page}`, import.meta.url), "utf8")]),
);
const home = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const releaseJson = JSON.parse(readFileSync(new URL("../vesper/release.json", import.meta.url), "utf8"));

test("ai-lab presents VesperOS as its project", () => {
  assert.match(home, /href="\/vesper\/"/);
  assert.match(home, /class="status">On your machine<\/p>\s*<h2>VesperOS<\/h2>/);
  assert.match(home, /runs on your machine/);
  assert.doesNotMatch(home, /ai-lab project/);
  assert.match(home, /Alpine Linux with a Hyprland desktop/);
  const header = home.slice(home.indexOf("<header"), home.indexOf("</header>"));
  assert.match(header, /href="\/vesper\/">VesperOS<\/a>/);
  assert.match(header, /<p class="word">/);
});

test("every VesperOS page names ai-lab and stays on a phone", () => {
  for (const [page, source] of Object.entries(html)) {
    assert.match(source, /On your machine/, page);
    assert.doesNotMatch(source, /Skip to content/, page);
    assert.doesNotMatch(source, /ai-lab project/i, page);
    assert.match(source, /href="\/"/, page);
    assert.match(source, /viewport-fit=cover/, page);
    assert.match(source, /href="\/vesper\/vesper\.css"/, page);
    assert.match(source, /class="parent" href="\/">ai-lab<\/a>/, page);
    assert.doesNotMatch(source, /linux mint/i, page);
    assert.doesNotMatch(source, /placebo/i, page);
    assert.doesNotMatch(source, /macbook|thinkpad|framework|xps|pixelbook/i, page);
  }
});

test("phone layout keeps commands inside the page", () => {
  const css = readFileSync(new URL("../vesper/vesper.css", import.meta.url), "utf8");
  assert.match(css, /viewport-fit|safe-area-inset-top/);
  assert.match(css, /min-height:\s*48px/);
  assert.match(css, /\.command code[\s\S]*min-width:\s*0/);
  assert.match(css, /flex-direction:\s*column/);
});

test("download links the stable ISO and its sha256, with a 4.0.9 fallback", () => {
  const download = html["download/index.html"];
  assert.match(download, new RegExp(FALLBACK.iso.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(download, new RegExp(FALLBACK.shaUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(download, new RegExp(FALLBACK.sha256));
  assert.match(download, /data-vesper-href="iso"/);
  assert.match(download, /data-vesper-text="sha256"/);
  assert.equal(releaseJson.tag, FALLBACK.tag);
  assert.equal(releaseJson.sha256, FALLBACK.sha256);
  assert.equal(releaseJson.iso, FALLBACK.iso);
  assert.match(html["install/index.html"], /vesper-ctl install/);
  assert.match(html["features/index.html"], /vesper-update --rollback/);
  assert.match(html["changelog/index.html"], /4\.0\.9/);
});

test("a GitHub release becomes a download, and a bad payload does not", () => {
  const parsed = parseGitHubRelease({
    tag_name: "v4.0.9",
    draft: false,
    prerelease: false,
    published_at: "2026-12-06T09:08:21Z",
    html_url: FALLBACK.page,
    assets: [
      {
        name: FALLBACK.name,
        browser_download_url: FALLBACK.iso,
        size: FALLBACK.size,
        digest: `sha256:${FALLBACK.sha256}`,
      },
      { name: `${FALLBACK.name}.sha256`, browser_download_url: FALLBACK.shaUrl },
    ],
  });
  assert.equal(parsed.sha256, FALLBACK.sha256);
  assert.equal(parsed.iso, FALLBACK.iso);
  assert.equal(formatSize(FALLBACK.size), "674.1 MiB");
  assert.equal(formatDate(FALLBACK.published), "6 Dec 2026");
  assert.match(presentRelease(parsed).verify, /sha256sum -c vesperos-4\.0\.9-x86_64\.iso\.sha256/);
  assert.equal(compareVersions("4.0.10", "4.0.9"), 1);
  assert.equal(compareVersions("4.0.9", "5.0.0"), -1);
  assert.equal(parseGitHubRelease({ tag_name: "v9.0.0", draft: true, assets: [] }), null);
  assert.equal(
    normalizeRelease({ ...FALLBACK, iso: "https://example.com/vesper.iso" }),
    null,
  );
});
