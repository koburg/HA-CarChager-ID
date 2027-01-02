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
  return {
    classList: { toggle() {} },
    style: {},
    setAttribute: (name, value) => attributes.set(name, String(value)),
    getAttribute: name => attributes.get(name) ?? null,
    removeAttribute: name => attributes.delete(name),
  };
}

function render(config) {
  const elements = new Map();
  const get = selector => {
    if (!elements.has(selector)) elements.set(selector, element());
    return elements.get(selector);
  };
  const cables = [element(), element(), element(), element()];
  const card = Object.create(Card.prototype);
  card._config = config;
  card._hass = { states: {} };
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
        assert.equal(get(".charger").getAttribute("transform"), right ? "translate(770.75 0)" : "translate(-22.75 0)");
        assert.equal(get(".charger-label").getAttribute("x"), right ? "896.75" : "103.25");
        assert.ok(portX >= 9 && portX <= 991);
        assert.ok(portY >= 9 && portY <= 451);
        for (const cable of cables) assert.ok(cable.getAttribute("d").endsWith(`${portX} ${portY}`));
      }
    }
  });
}
