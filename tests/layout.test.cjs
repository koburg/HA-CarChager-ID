const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

let Card;
vm.runInNewContext(readFileSync(join(__dirname, "..", "HA-CarChager-ID.js"), "utf8"), {
  HTMLElement: class {},
  customElements: { define: (_name, card) => { Card = card; } },
  window: {},
});

function element() {
  const attributes = new Map();
  const classes = new Set();
  return {
    classList: {
      toggle: (name, force) => force ? classes.add(name) : classes.delete(name),
      contains: name => classes.has(name),
    },
    style: {},
    setAttribute: (name, value) => attributes.set(name, String(value)),
    getAttribute: name => attributes.get(name) ?? null,
    removeAttribute: name => attributes.delete(name),
  };
}

function render(config, width = 1000, states = {}) {
  const elements = new Map();
  const get = selector => {
    if (!elements.has(selector)) elements.set(selector, element());
    return elements.get(selector);
  };
  const cables = [element(), element(), element(), element()];
  get("ha-card").getBoundingClientRect = () => ({ left: 0, right: width, width });
  get("svg").getBoundingClientRect = () => ({ left: 0, right: width, width });
  const card = Object.create(Card.prototype);
  card._config = config;
  card._hass = { states };
  card._media = { image: {}, logo: {} };
  card._mediaUrl = field => field === "image" ? "/local/car.svg" : "";
  card.shadowRoot = {
    querySelector: get,
    querySelectorAll: selector => selector === ".cable" ? cables : [get(".car-image"), get(".car-outline")],
  };
  card._render();
  return { get, cables };
}

for (const side of ["left", "right"]) {
  test(`car, charger and configured port stay aligned on the ${side}`, () => {
    const right = side === "right";
    const center = right ? 485 : 515;
    for (const x of [130, 245, 930]) {
      for (const y of [50, 220, 300]) {
        const { get, cables } = render({ charger_side: side, port_x: x, port_y: y });
        const portX = Math.max(15, Math.min(985, center + (x - 500) * 1.2));
        const portY = Math.max(15, Math.min(445, 300 + (y - 300) * 1.2));
        const carTransform = `translate(${center} 300) scale(1.2) translate(-500 -300)`;
        assert.equal(get(".car-image").getAttribute("transform"), carTransform);
        assert.equal(get(".car-outline").getAttribute("transform"), carTransform);
        assert.equal(get(".port").getAttribute("transform"), `translate(${portX} ${portY})`);
        assert.equal(get(".charger").getAttribute("transform"), right ? "translate(828 0)" : "translate(-80 0)");
        assert.equal(get(".charger-label").getAttribute("x"), right ? "954" : "46");
        assert.ok(portX >= 9 && portX <= 991);
        assert.ok(portY >= 9 && portY <= 451);
        for (const cable of cables) assert.ok(cable.getAttribute("d").endsWith(`${portX} ${portY}`));
      }
    }
  });

  test(`charger stays 15 pixels from the ${side} edge at multiple widths`, () => {
    const right = side === "right";
    for (const width of [320, 500, 1000]) {
      const { get, cables } = render({ charger_side: side }, width);
      const offset = Number(get(".charger").getAttribute("transform").match(/^translate\(([^ ]+)/)[1]);
      const chargerLeft = (offset + 95) * width / 1000;
      const chargerRight = (offset + 157) * width / 1000;
      assert.ok(Math.abs((right ? width - chargerRight : chargerLeft) - 15) < 1e-8);
      assert.equal(Number(get(".charger-label").getAttribute("x")), offset + 126);
      for (const cable of cables) assert.ok(cable.getAttribute("d").startsWith(`M${offset + (right ? 101 : 151)} 195`));
    }
  });

  test(`car size keeps the outline, port and cable aligned on the ${side}`, () => {
    const center = side === "right" ? 485 : 515;
    for (const size of [50, 90, 150]) {
      const { get, cables } = render({ charger_side: side, car_size: size, port_x: 245, port_y: 220 });
      const scale = size / 100;
      const x = center + (245 - 500) * scale;
      const y = 300 + (220 - 300) * scale;
      const transform = `translate(${center} 300) scale(${scale}) translate(-500 -300)`;
      assert.equal(get(".car-image").getAttribute("transform"), transform);
      assert.equal(get(".car-outline").getAttribute("transform"), transform);
      assert.equal(get(".port").getAttribute("transform"), `translate(${x} ${y})`);
      for (const cable of cables) assert.ok(cable.getAttribute("d").endsWith(`${x} ${y}`));
    }
  });
}

test("rejects invalid car sizes and accepts supported bounds", () => {
  const card = Object.create(Card.prototype);
  card._render = () => {};
  for (const size of [50, 120, 150]) assert.doesNotThrow(() => card.setConfig({ car_size: size }));
  for (const size of [49, 151, "120", NaN, null]) {
    assert.throws(() => card.setConfig({ car_size: size }), /car_size skal være mellem 50 og 150/);
  }
});

test("Easee awaiting authorization shows a connected cable without charging only for the connected car", () => {
  const config = { charger_mode: "easee", charger_entity: "sensor.charger", connection_entity: "sensor.car" };
  for (const [carState, expected, connected] of [
    ["True", "Forbundet til lader", true],
    ["False", "Ikke forbundet til lader", false],
    ["unavailable", "Forbindelse ukendt", false],
  ]) {
    const { get } = render(config, 1000, {
      "sensor.car": { state: carState },
      "sensor.charger": { state: "awaiting_authorization" },
    });
    assert.equal(get(".connection").textContent, expected);
    assert.equal(get(".visual").classList.contains("not-connected"), !connected);
    assert.equal(get(".visual").classList.contains("active"), false);
  }
});
