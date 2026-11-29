// Book files are kept in a GitHub release per sprint (tag sprint-NNNN), with a
// manifest of every file's SHA-256 so nothing can go missing unnoticed.

import { createHash } from "node:crypto";

export const tagFor = (sprintNumber) => `sprint-${String(sprintNumber).padStart(4, "0")}`;

export const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");

export function slugFor(route) {
  return route === "/" ? "home" : route.replace(/^\//, "").replace(/\//g, "_");
}

// repo: "owner/name". token: a token with contents: write on the repo.
export function releaseStore({ repo, token, fetchImpl = fetch }) {
  if (!repo || !token) throw new Error("GITHUB_REPOSITORY and GITHUB_TOKEN are needed to store book files.");
  const api = `https://api.github.com/repos/${repo}`;
  const headers = {
    authorization: `Bearer ${token}`,
    accept: "application/vnd.github+json",
    "x-github-api-version": "2022-11-28",
  };

  async function ok(res, what) {
    if (res.ok) return res.status === 204 ? null : res.json();
    throw new Error(`${what} failed: HTTP ${res.status} ${await res.text()}`);
  }

  return {
    async release(sprintNumber) {
      const tag = tagFor(sprintNumber);
      const found = await fetchImpl(`${api}/releases/tags/${tag}`, { headers });
      if (found.status !== 404) return ok(found, `Reading release ${tag}`);
      const created = await fetchImpl(`${api}/releases`, {
        method: "POST",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({
          tag_name: tag,
          name: `Sprint ${sprintNumber}`,
          body: `Captures and book files for Sprint ${sprintNumber}.`,
          make_latest: "false",
        }),
      });
      return ok(created, `Creating release ${tag}`);
    },

    // Uploads one file to the release, replacing a file of the same name.
    // Returns the file's download address.
    async upload(release, name, buffer, contentType) {
      const existing = (release.assets ?? []).find((a) => a.name === name);
      if (existing) {
        await ok(await fetchImpl(`${api}/releases/assets/${existing.id}`, { method: "DELETE", headers }), `Replacing ${name}`);
      }
      const target = `${release.upload_url.replace(/\{.*\}$/, "")}?name=${encodeURIComponent(name)}`;
      const asset = await ok(
        await fetchImpl(target, {
          method: "POST",
          headers: { ...headers, "content-type": contentType, "content-length": String(buffer.length) },
          body: buffer,
        }),
        `Uploading ${name}`,
      );
      return asset.browser_download_url;
    },
  };
}
