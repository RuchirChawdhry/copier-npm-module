import { manifest } from "./index-source.mjs";

const registry = "https://registry.npmjs.org/";

// Summarize the registry's abbreviated metadata rather than returning the entire package document.
function summarize(doc, pkg) {
  const versions = doc.versions ?? {};
  const tags = doc["dist-tags"] ?? {};
  const latest = versions[tags.latest];
  return { state: "found", name: pkg.name, localVersion: pkg.version,
    localVersionPublished: Object.hasOwn(versions, pkg.version), latest: tags.latest ?? null,
    distTags: tags, versionCount: Object.keys(versions).length, modified: doc.modified ?? null,
    latestDeprecated: Boolean(latest?.deprecated) };
}

// Read metadata for this repository's package only, without credentials or publish permissions.
export async function registryInfo(pkg = manifest(), request = fetch) {
  const base = { name: pkg.name, localVersion: pkg.version, registry };
  try {
    const response = await request(registry + encodeURIComponent(pkg.name), {
      headers: { Accept: "application/vnd.npm.install-v1+json" },
      signal: AbortSignal.timeout(5000), redirect: "error",
    });
    if (response.status === 404) return { ...base, state: "not-found", localVersionPublished: null,
      note: "Public package metadata not found; this does not prove the name can be registered." };
    if (!response.ok) return { ...base, state: "unavailable", httpStatus: response.status };
    return { ...base, ...summarize(await response.json(), pkg) };
  } catch {
    return { ...base, state: "unavailable", reason: "Registry request or response failed" };
  }
}

