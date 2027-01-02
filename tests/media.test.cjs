const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

let Card;
const context = {
  HTMLElement: class {},
  customElements: { define: (_name, card) => { Card = card; } },
  window: {},
  console: { error() {} },
  setTimeout: (callback, delay) => ({ callback, delay }),
  clearTimeout: timer => { if (timer) timer.cleared = true; },
};
vm.runInNewContext(readFileSync(join(__dirname, "..", "HA-CarChager-ID.js"), "utf8"), context);

function makeCard(config, callWS) {
  const card = Object.create(Card.prototype);
  card._resizeObserver = { disconnect() {} };
  card._media = { image: { generation: 0 }, logo: { generation: 0 } };
  card._config = config;
  card._hass = { callWS, hassUrl: url => `https://home.example${url}` };
  card._render = () => {};
  return card;
}

const flush = () => new Promise(resolve => setImmediate(resolve));
const selection = id => ({ media_content_id: `media-source://media_source/local/${id}` });

test("resolves selected media and preserves manual URL fallback", async () => {
  const calls = [];
  const card = makeCard({ image: "/local/old.svg", image_media: selection("car.svg") }, async request => {
    calls.push(request);
    return { url: "/media/local/car.svg?authSig=example" };
  });

  assert.equal(card._mediaUrl("image"), "");
  await flush();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].type, "media_source/resolve_media");
  assert.equal(card._mediaUrl("image"), "https://home.example/media/local/car.svg?authSig=example");
  const refresh = card._media.image.timer;
  assert.equal(refresh.delay, 23 * 60 * 60 * 1000);

  card._config.use_image_media = false;
  assert.equal(card._mediaUrl("image"), "/local/old.svg");
  assert.equal(refresh.cleared, true);
});

test("ignores stale results when the selection changes or card disconnects", async () => {
  const pending = new Map();
  const card = makeCard({ image_media: selection("first.svg") }, request => new Promise(resolve => {
    pending.set(request.media_content_id, resolve);
  }));
  card._mediaUrl("image");
  await flush();
  card._config.image_media = selection("second.svg");
  card._mediaUrl("image");
  await flush();
  pending.get(selection("second.svg").media_content_id)({ url: "/second.svg" });
  await flush();
  pending.get(selection("first.svg").media_content_id)({ url: "/first.svg" });
  await flush();
  assert.equal(card._mediaUrl("image"), "https://home.example/second.svg");

  card._config.image_media = selection("third.svg");
  card._mediaUrl("image");
  await flush();
  card.disconnectedCallback();
  pending.get(selection("third.svg").media_content_id)({ url: "/third.svg" });
  await flush();
  assert.equal(card._media.image.url, "");
  assert.equal(card._media.image.id, undefined);
});

test("reports media resolution failures and retries", async () => {
  let attempts = 0;
  const card = makeCard({ logo_media: selection("logo.svg") }, async () => {
    if (++attempts === 1) throw new Error("offline");
    return { url: "/logo.svg" };
  });
  card._mediaUrl("logo");
  await flush();
  assert.equal(card._media.logo.error, true);
  const retry = card._media.logo.timer;
  assert.equal(retry.delay, 60 * 1000);
  retry.callback();
  await flush();
  assert.equal(card._media.logo.error, false);
  assert.equal(card._mediaUrl("logo"), "https://home.example/logo.svg");
  assert.equal(attempts, 2);
});
