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
    // The sprint's release, drafts included, or null.
    async find(sprintNumber) {
      const tag = tagFor(sprintNumber);
      for (let page = 1; page <= 5; page++) {
        const list = await ok(await fetchImpl(`${api}/releases?per_page=100&page=${page}`, { headers }), "Listing releases");
        const found = list.find((r) => r.tag_name === tag);
        if (found) return found;
        if (list.length < 100) break;
      }
      return null;
    },

    // The sprint's release, made if missing. A draft stays private and untagged
    // until publish(); the loop drafts it before the merge and publishes it at
    // ship.
    async release(sprintNumber, { draft = false } = {}) {
      const found = await this.find(sprintNumber);
      if (found) return found;
      const created = await fetchImpl(`${api}/releases`, {
        method: "POST",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({
          tag_name: tagFor(sprintNumber),
          name: `Sprint ${sprintNumber}`,
          body: `Captures and book files for Sprint ${sprintNumber}.`,
          draft,
          make_latest: "false",
        }),
      });
      return ok(created, `Creating release ${tagFor(sprintNumber)}`);
    },

    // Publishes a draft at the given commit. Returns the release, whose files
    // now have their public addresses.
    async publish(release, commit) {
      if (!release.draft) return release;
      const res = await fetchImpl(`${api}/releases/${release.id}`, {
        method: "PATCH",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({ draft: false, make_latest: "false", ...(commit ? { target_commitish: commit } : {}) }),
      });
      return ok(res, `Publishing ${release.tag_name}`);
    },

    // Takes one file out of the release. Returns whether it was there.
    async remove(release, name) {
      const existing = (release.assets ?? []).find((a) => a.name === name);
      if (!existing) return false;
      await ok(await fetchImpl(`${api}/releases/assets/${existing.id}`, { method: "DELETE", headers }), `Removing ${name}`);
      release.assets = release.assets.filter((a) => a !== existing);
      return true;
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
