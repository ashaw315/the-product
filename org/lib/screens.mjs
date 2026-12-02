// Pictures of the homepage for the user's weekly reading.
//
// The pictures live as release files, and GitHub serves those as
// application/octet-stream, so the type comes from the file's own first
// bytes. Anything that isn't a picture the API takes is left out.

export function imageType(bytes) {
  const b = Buffer.from(bytes);
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 6 && /^GIF8[79]a$/.test(b.subarray(0, 6).toString("latin1"))) return "image/gif";
  if (b.length >= 12 && b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  return null;
}

export async function screensFrom(captures, { fetch = globalThis.fetch, log = () => {} } = {}) {
  const screens = [];
  for (const c of captures) {
    try {
      const res = await fetch(c.image_url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const bytes = Buffer.from(await res.arrayBuffer());
      const media_type = imageType(bytes);
      if (!media_type) throw new Error("not a picture");
      screens.push({ media_type, data: bytes.toString("base64") });
    } catch (error) {
      log(`Skipping the Sprint ${c.sprint_number} capture (${error.message}).`);
    }
  }
  return screens;
}
