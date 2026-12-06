export const FALLBACK = {
  tag: "v4.0.9",
  version: "4.0.9",
  name: "vesperos-4.0.9-x86_64.iso",
  iso: "https://github.com/rawanaljarazi-create/vesper-os/releases/download/v4.0.9/vesperos-4.0.9-x86_64.iso",
  shaUrl: "https://github.com/rawanaljarazi-create/vesper-os/releases/download/v4.0.9/vesperos-4.0.9-x86_64.iso.sha256",
  sha256: "4514982f661a84c7fb11e98bd827a2898b1e72247b8bb11d4459af292e27df8a",
  size: 706840576,
  published: "2026-12-06T09:08:21Z",
  page: "https://github.com/rawanaljarazi-create/vesper-os/releases/tag/v4.0.9",
  source: "fallback",
};

const ISO_PREFIX = "https://github.com/rawanaljarazi-create/vesper-os/releases/download/";
const PAGE_PREFIX = "https://github.com/rawanaljarazi-create/vesper-os/releases/";
const CACHE_KEY = "vesper-release";

export function compareVersions(a, b) {
  const left = String(a).replace(/^v/, "").split(".").map((part) => parseInt(part, 10) || 0);
  const right = String(b).replace(/^v/, "").split(".").map((part) => parseInt(part, 10) || 0);
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const delta = (left[index] || 0) - (right[index] || 0);
    if (delta) return delta;
  }
  return 0;
}

export function formatSize(bytes) {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size <= 0) return "";
  const mib = size / (1024 * 1024);
  const digits = mib >= 10 && Math.abs(mib - Math.round(mib)) < 0.05 ? 0 : 1;
  return `${mib.toFixed(digits)} MiB`;
}

export function formatDate(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function sourceLabel(source, version) {
  if (source === "github") return "Latest stable release on GitHub.";
  if (source === "build") return "Release recorded when this site was built.";
  return `Showing VesperOS ${version}. A live lookup did not replace it.`;
}

export function normalizeRelease(input) {
  if (!input || typeof input !== "object") return null;
  const tag = String(input.tag || "");
  const iso = String(input.iso || "");
  const name = String(input.name || "");
  if (!/^v\d+\.\d+\.\d+$/.test(tag)) return null;
  if (!iso.startsWith(ISO_PREFIX) || !name.endsWith(".iso")) return null;
  const sha256 = String(input.sha256 || "").toLowerCase();
  if (sha256 && !/^[a-f0-9]{64}$/.test(sha256)) return null;
  const shaUrl = String(input.shaUrl || "");
  if (shaUrl && !shaUrl.startsWith(ISO_PREFIX)) return null;
  const page = String(input.page || "");
  if (page && !page.startsWith(PAGE_PREFIX)) return null;
  return {
    tag,
    version: String(input.version || tag.replace(/^v/, "")),
    name,
    iso,
    shaUrl,
    sha256,
    size: Number(input.size) || 0,
    published: String(input.published || ""),
    page,
    source: String(input.source || ""),
  };
}

export function parseGitHubRelease(data) {
  if (!data || data.draft || data.prerelease) return null;
  const assets = Array.isArray(data.assets) ? data.assets : [];
  const iso = assets.find((asset) => typeof asset?.name === "string" && asset.name.endsWith(".iso"));
  if (!iso) return null;
  const shaAsset = assets.find(
    (asset) => typeof asset?.name === "string" && asset.name.endsWith(".iso.sha256"),
  );
  let sha256 = "";
  if (typeof iso.digest === "string" && iso.digest.startsWith("sha256:")) {
    sha256 = iso.digest.slice("sha256:".length).toLowerCase();
  }
  return normalizeRelease({
    tag: data.tag_name,
    version: String(data.tag_name || "").replace(/^v/, ""),
    name: iso.name,
    iso: iso.browser_download_url,
    shaUrl: shaAsset?.browser_download_url || "",
    sha256,
    size: iso.size,
    published: data.published_at,
    page: data.html_url,
    source: "github",
  });
}

export function presentRelease(release) {
  return {
    version: release.version,
    tag: release.tag,
    name: release.name,
    iso: release.iso,
    shaUrl: release.shaUrl || release.page,
    page: release.page,
    sha256: release.sha256 || "Published in the checksum file.",
    sizeLabel: formatSize(release.size),
    dateLabel: formatDate(release.published),
    verify: `sha256sum -c ${release.name}.sha256`,
    sourceLabel: sourceLabel(release.source, release.version),
  };
}

export function applyRelease(release, root = document) {
  const view = presentRelease(release);
  root.querySelectorAll("[data-vesper-text]").forEach((node) => {
    const key = node.getAttribute("data-vesper-text");
    const value = view[key];
    if (value) node.textContent = value;
  });
  root.querySelectorAll("[data-vesper-href]").forEach((node) => {
    const key = node.getAttribute("data-vesper-href");
    const value = view[key];
    if (value) node.setAttribute("href", value);
  });
}

function readCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!saved || Date.now() - saved.at > 60 * 60 * 1000) return null;
    return normalizeRelease(saved.release);
  } catch {
    return null;
  }
}

function writeCache(release) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), release }));
  } catch {
    /* private mode can reject storage */
  }
}

function initCopy(root) {
  root.querySelectorAll("[data-copy], [data-copy-target]").forEach((button) => {
    if (button.dataset.copyBound) return;
    button.dataset.copyBound = "1";
    button.addEventListener("click", async () => {
      const target = button.getAttribute("data-copy-target");
      const node = target ? root.querySelector(target) : null;
      const text = (node ? node.textContent : button.getAttribute("data-copy") || "").trim();
      if (!text) return;
      const previous = button.textContent;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const area = root.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.left = "-999px";
        root.body.append(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }
      button.textContent = "Copied";
      window.setTimeout(() => {
        button.textContent = previous;
      }, 1400);
    });
  });
}

async function boot() {
  initCopy(document);
  if (!document.querySelector("[data-vesper-text], [data-vesper-href]")) return;

  let current = { ...FALLBACK };
  const cached = readCache();
  if (cached && compareVersions(cached.version, current.version) >= 0) current = cached;
  applyRelease(current);

  try {
    const response = await fetch("/vesper/release.json", { cache: "no-cache" });
    if (response.ok) {
      const parsed = normalizeRelease(await response.json());
      if (parsed && compareVersions(parsed.version, current.version) >= 0) {
        current = parsed;
        applyRelease(current);
      }
    }
  } catch {
    /* the HTML fallback stays */
  }

  try {
    const response = await fetch(
      "https://api.github.com/repos/rawanaljarazi-create/vesper-os/releases/latest",
      { headers: { Accept: "application/vnd.github+json" } },
    );
    if (response.ok) {
      const parsed = parseGitHubRelease(await response.json());
      if (parsed && compareVersions(parsed.version, FALLBACK.version) >= 0) {
        if (!parsed.sha256 && parsed.tag === FALLBACK.tag) {
          parsed.sha256 = FALLBACK.sha256;
          parsed.shaUrl = parsed.shaUrl || FALLBACK.shaUrl;
        }
        current = parsed;
        applyRelease(current);
        writeCache(current);
      }
    }
  } catch {
    /* keep the build record or the fallback */
  }
}

if (typeof document !== "undefined") boot();
