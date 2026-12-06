import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { FALLBACK, compareVersions, parseGitHubRelease } from "../site/vesper/release.mjs";

const LATEST = "https://api.github.com/repos/rawanaljarazi-create/vesper-os/releases/latest";

export async function writeVesperRelease(vesperDir) {
  const target = join(vesperDir, "release.json");
  let release = { ...FALLBACK, source: "fallback" };
  try {
    const response = await fetch(LATEST, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "ai-lab-vesper-site",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`GitHub responded ${response.status}`);
    const parsed = parseGitHubRelease(await response.json());
    if (!parsed) throw new Error("latest release has no ISO");
    if (compareVersions(parsed.version, FALLBACK.version) < 0) {
      console.warn(`vesper: ignoring ${parsed.tag}; older than fallback ${FALLBACK.tag}`);
    } else {
      if (!parsed.sha256 && parsed.tag === FALLBACK.tag) {
        parsed.sha256 = FALLBACK.sha256;
        parsed.shaUrl = parsed.shaUrl || FALLBACK.shaUrl;
      }
      release = { ...parsed, source: "build" };
    }
  } catch (error) {
    console.warn(`vesper: using ${FALLBACK.tag} fallback (${error.message})`);
  }
  await writeFile(target, `${JSON.stringify(release, null, 2)}\n`);
  console.log(`vesper: ${release.tag} (${release.source})`);
  return release;
}
