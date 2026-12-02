import { test } from "node:test";
import assert from "node:assert/strict";

import { imageType, screensFrom } from "../lib/screens.mjs";

const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46]);
const pdf = Buffer.from("%PDF-1.7\n");

const served = (bytes) => async () => ({
  ok: true,
  status: 200,
  // GitHub serves release files under this type, whatever they hold.
  headers: new Headers({ "content-type": "application/octet-stream" }),
  arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
});

test("a picture's type comes from its own bytes", () => {
  assert.equal(imageType(png), "image/png");
  assert.equal(imageType(jpeg), "image/jpeg");
  assert.equal(imageType(Buffer.from("GIF89a....")), "image/gif");
  assert.equal(imageType(Buffer.from("RIFF\0\0\0\0WEBPVP8 ")), "image/webp");
  assert.equal(imageType(pdf), null);
  assert.equal(imageType(Buffer.alloc(0)), null);
});

test("release files reach the user as pictures the API takes", async () => {
  const screens = await screensFrom([{ sprint_number: 1, image_url: "https://example.test/home-view.jpg" }], { fetch: served(jpeg) });
  assert.equal(screens.length, 1);
  assert.equal(screens[0].media_type, "image/jpeg");
  assert.equal(screens[0].data, jpeg.toString("base64"));
});

test("a file that isn't a picture, or a link that isn't an address, is left out", async () => {
  const lines = [];
  const screens = await screensFrom(
    [
      { sprint_number: 1, image_url: "https://example.test/home.pdf" },
      { sprint_number: 1, image_url: "/archive/sprint-0001" },
    ],
    { fetch: async (url) => (url.startsWith("/") ? Promise.reject(new TypeError("Failed to parse URL")) : served(pdf)()), log: (l) => lines.push(l) },
  );
  assert.deepEqual(screens, []);
  assert.equal(lines.length, 2);
});
