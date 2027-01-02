const EASEE_CONNECTED_STATES = new Set(["awaiting_authorization", "awaiting_start", "charging", "ready_to_charge", "completed"]);
const MEDIA_REFRESH_MS = 23 * 60 * 60 * 1000;
const MEDIA_RETRY_MS = 60 * 1000;

class HACarChagerID extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        ha-card { overflow: hidden; color: #eef6fa; background: radial-gradient(ellipse at 42% 42%, #1c3e45 0%, #14252d 42%, #101a25 100%); }
        * { box-sizing: border-box; }
        .top { display: flex; justify-content: space-between; gap: 16px; padding: 24px 28px 0; align-items: flex-start; }
        .heading { min-width: 0; }
        .heading.has-logo { display: grid; grid-template-columns: 52px minmax(0, 1fr); column-gap: 12px; align-items: center; }
        .heading.has-logo .logo { grid-column: 1; grid-row: 2; }
        .heading.has-logo .eyebrow { grid-column: 2; grid-row: 1; }
        .heading.has-logo h2 { grid-column: 2; grid-row: 2; }
        .heading.has-logo .connection { grid-column: 2; grid-row: 3; }
        .heading.has-logo .charger-state { grid-column: 2; grid-row: 4; }
        .logo { width: 52px; height: 52px; object-fit: contain; flex: none; }
        .eyebrow { color: #a7c0c6; font-size: .73rem; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
        h2 { margin: 6px 0; font-size: clamp(1.5rem, 4vw, 2.3rem); overflow-wrap: anywhere; }
        .connection { color: #c4d7d9; font-size: .88rem; }
        .charger-state { color: #a7c0c6; font-size: .8rem; margin-top: 4px; }
        .status { padding: 8px 12px; border: 1px solid #536b6b; border-radius: 20px; font-size: .8rem; font-weight: 700; text-align: center; }
        .active .status { color: #a2f3cb; border-color: #457d6d; background: #183c34; }
        svg { display: block; width: 100%; }
        .flow { stroke-dasharray: 4 14; animation: flow 1s linear infinite; }
        :not(.active) > svg .flow, :not(.active) > svg .glow { display: none; }
        .not-connected .cable, .not-connected .car-outline, .no-image .cable, .no-image .port, .no-image .car-outline, .no-outline .car-outline { display: none; }
        @keyframes flow { to { stroke-dashoffset: -18; } }
        @media (prefers-reduced-motion: reduce) { .flow { animation: none; } }
        .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 1px; border-top: 1px solid #3b5559; background: #3b5559; }
        .stat { padding: 16px 22px; background: #14242c; }
        .stat span { display: block; color: #a7c0c6; font-size: .78rem; }
        .stat strong { display: block; margin-top: 5px; font-size: 1.25rem; }
        .warning { padding: 12px 22px; background: #513c20; color: #fff3d4; font-size: .85rem; }
        [hidden] { display: none !important; }
        @media (max-width: 500px) { .top { padding: 18px 16px 0; } .stat { padding: 14px 16px; } }
      </style>
      <ha-card>
        <div class="visual">
          <div class="top">
            <div class="heading"><div class="eyebrow">Elbil &amp; opladning</div><img class="logo" alt="" hidden><h2></h2><div class="connection"></div><div class="charger-state" hidden></div></div>
            <div class="status"></div>
          </div>
          <svg viewBox="0 0 1000 460" role="img" aria-label="Bil, ladestander og batteripakke">
            <defs>
              <linearGradient id="charge" x1="0" x2="1"><stop stop-color="#70e7ba"/><stop offset="1" stop-color="#b6ffb5"/></linearGradient>
              <filter id="glow"><feGaussianBlur stdDeviation="7"/></filter>
              <filter id="car-outline-filter" x="-5%" y="-5%" width="110%" height="110%">
                <feMorphology in="SourceAlpha" operator="dilate" radius="4" result="expanded"/>
                <feComposite in="expanded" in2="SourceAlpha" operator="out" result="outline"/>
                <feFlood class="outline-color" flood-color="#66eea2" result="color"/>
                <feComposite in="color" in2="outline" operator="in"/>
              </filter>
              <clipPath id="battery-clip"><path d="M365 314 H656 L685 327 V350 L656 365 H365 L337 350 V327 Z"/></clipPath>
            </defs>
            <ellipse cx="500" cy="300" rx="367" ry="16" fill="#030b0f" opacity=".35"/>
            <g class="charger">
              <rect x="95" y="101" width="62" height="154" rx="23" fill="#c6d8d6"/>
              <rect x="101" y="107" width="50" height="100" rx="18" fill="#1b3039"/>
              <rect x="114" y="126" width="24" height="32" rx="5" fill="#2f4d54"/>
              <path d="M127 131l-7 12h6l-2 10 9-14h-6l3-8z" fill="#96f3c1"/>
              <rect x="119" y="185" width="14" height="4" rx="2" fill="#81e8b3"/>
              <path d="M126 255v65" stroke="#71878c" stroke-width="8"/>
            </g>
            <image class="car-outline" x="132.5" y="-35" width="735" height="413.4" preserveAspectRatio="xMidYMid meet" filter="url(#car-outline-filter)" pointer-events="none"/>
            <image class="car-image" x="132.5" y="-35" width="735" height="413.4" preserveAspectRatio="xMidYMid meet"/>
            <text class="missing-image" x="500" y="205" text-anchor="middle" fill="#b9cdd0" font-size="21">Vælg et bilbillede i kortets indstillinger</text>
            <path class="cable cable-edge" fill="none" stroke="#6b8181" stroke-width="18" stroke-linecap="round"/>
            <path class="cable cable-base" fill="none" stroke="#19282d" stroke-width="13" stroke-linecap="round"/>
            <path class="cable glow" fill="none" stroke="#75f7bd" stroke-width="12" opacity=".6" filter="url(#glow)"/>
            <path class="cable flow" fill="none" stroke="#a3ffd2" stroke-width="5" stroke-linecap="round"/>
            <g class="port"><circle r="9" fill="#143a34" stroke="#9bf2c9" stroke-width="3"/><circle r="3" fill="#d2ffe3"/></g>
            <g transform="translate(511 435) scale(1.5) translate(-511 -375)">
              <path d="M337 347 L365 335 H656 L685 347 V359 L656 375 H365 L337 359 Z" fill="#112a2e" stroke="#6b9990" stroke-width="2"/>
              <path d="M365 314 H656 L685 327 V350 L656 365 H365 L337 350 V327 Z" fill="#264943" stroke="#83b5a2" stroke-width="2"/>
              <rect class="battery-fill" x="337" y="314" width="0" height="51" fill="url(#charge)" opacity=".8" clip-path="url(#battery-clip)"/>
              <path d="M365 315 V365 M389 315 V365 M413 315 V365 M437 315 V365 M461 315 V365 M485 315 V365 M509 315 V365 M533 315 V365 M557 315 V365 M581 315 V365 M605 315 V365 M629 315 V365 M653 315 V365" fill="none" stroke="#122d2d" stroke-width="3" opacity=".7"/>
              <rect x="466" y="325" width="90" height="29" rx="8" fill="#112a2e" opacity=".86"/>
              <text class="battery-label" x="511" y="347" text-anchor="middle" fill="#f3fffb" font-size="20" font-weight="800">—</text>
            </g>
            <text class="charger-label" x="126" y="352" text-anchor="middle" fill="#a5bec1" font-size="13">LADESTANDER</text>
          </svg>
        </div>
        <div class="stats">
          <div class="stat"><span>Batteri</span><strong class="battery-value">Ukendt</strong></div>
          <div class="stat range" hidden><span>Rækkevidde</span><strong></strong></div>
          <div class="stat power" hidden><span>Laderens effekt</span><strong></strong></div>
          <div class="stat time" hidden><span>Tid til mål</span><strong></strong></div>
        </div>
        <div class="warning" hidden></div>
      </ha-card>`;
    this._imageFailed = false;
    this._logoFailed = false;
    this._media = {
      image: { generation: 0 },
      logo: { generation: 0 },
    };
    this._resizeObserver = new ResizeObserver(() => this._render());
    this.shadowRoot.querySelector(".car-image").addEventListener("error", () => {
      this._imageFailed = true;
      this._render();
    });
    this.shadowRoot.querySelector(".logo").addEventListener("error", () => {
      this._logoFailed = true;
      this._render();
    });
  }

  static getStubConfig() {
    return { name: "Min elbil", outline_style: "green", charger_side: "left", port_x: 245, port_y: 220 };
  }

  static getConfigForm() {
    const labels = {
      name: "Bilens navn",
      image_media: "Vælg bilbillede fra medier",
      use_image_media: "Brug det valgte mediebillede",
      image: "Bilbillede (URL)",
      car_size: "Bilens størrelse",
      logo_media: "Vælg logo fra medier",
      use_logo_media: "Brug det valgte medielogo",
      logo: "Logo (URL, valgfri)",
      outline_style: "Omrids ved forbindelse",
      battery_entity: "Bilens batteri",
      connection_entity: "Denne bil er forbundet til laderen",
      charger_mode: "Type ladestander",
      charger_entity: "Fælles laders status",
      charging_state: "Tilstand der betyder opladning (valgfri)",
      range_entity: "Bilens rækkevidde (valgfri)",
      power_entity: "Laderens effekt (valgfri)",
      time_entity: "Tid til mål (valgfri)",
      charger_side: "Ladestanderens placering",
      port_x: "Ladestik vandret",
      port_y: "Ladestik lodret",
    };
    const helpers = {
      connection_entity: "Vælg en entitet for netop denne bil. En fælles lader kan ikke identificere bilen. On/true betyder forbundet; off/false betyder ikke forbundet.",
      charger_mode: "Vælg Easee for at bruge status fra Easee-integrationen. Standard bevarer almindelig statusfortolkning.",
      charger_entity: "Vælg laderens status-entitet. Den kan bruges på flere bilkort, men forbindelsen skal også bekræftes for hver bil.",
      charging_state: "Kun for standard: Lad feltet stå tomt for charging, on eller true, eller angiv den præcise aktive tilstand. Easee bruger altid charging.",
      image_media: "Vælg et billede fra Home Assistants medier. Et valgt mediebillede bruges i stedet for billedadressen.",
      use_image_media: "Slå fra for at bruge billedadressen i stedet.",
      image: "Bruges, når der ikke er valgt et mediebillede, for eksempel /local/vw/bil-side.svg.",
      car_size: "Tilpas bilbilledets størrelse. 120 % svarer til kortets hidtidige størrelse; ladestikket følger med.",
      logo_media: "Vælg et logo fra Home Assistants medier. Et valgt medielogo bruges i stedet for logoadressen.",
      use_logo_media: "Slå fra for at bruge logoadressen i stedet.",
      logo: "Bruges, når der ikke er valgt et medielogo, for eksempel /local/vw/logo.svg.",
      outline_style: "Omridset vises kun, når denne bil er forbundet.",
      charger_side: "Vælg, om ladestanderen skal stå til venstre eller højre for bilen.",
      port_x: "Flyt ladestikket vandret på bilbilledet. Kablet følger med.",
      port_y: "Flyt ladestikket lodret på bilbilledet. Kablet følger med.",
    };
    return {
      schema: [
        { name: "name", selector: { text: {} } },
        { name: "image_media", selector: { media: { accept: ["image/*"] } } },
        { name: "use_image_media", default: true, selector: { boolean: {} } },
        { name: "image", selector: { text: {} } },
        { name: "car_size", default: 120, selector: { number: { min: 50, max: 150, step: 1, mode: "slider", unit_of_measurement: "%" } } },
        { name: "logo_media", selector: { media: { accept: ["image/*"] } } },
        { name: "use_logo_media", default: true, selector: { boolean: {} } },
        { name: "logo", selector: { text: {} } },
        { name: "outline_style", default: "green", selector: { select: { options: [{ value: "green", label: "Grøn" }, { value: "white", label: "Hvid" }, { value: "none", label: "Intet" }] } } },
        { name: "battery_entity", selector: { entity: {} } },
        { name: "connection_entity", required: true, selector: { entity: {} } },
        { name: "charger_mode", default: "standard", selector: { select: { options: [{ value: "standard", label: "Standard" }, { value: "easee", label: "Easee" }] } } },
        { name: "charger_entity", required: true, selector: { entity: {} } },
        { name: "charging_state", selector: { text: {} } },
        { name: "range_entity", selector: { entity: {} } },
        { name: "power_entity", selector: { entity: {} } },
        { name: "time_entity", selector: { entity: {} } },
        { name: "charger_side", default: "left", selector: { select: { options: [{ value: "left", label: "Venstre" }, { value: "right", label: "Højre" }] } } },
        { name: "port_x", default: 245, selector: { number: { min: 130, max: 930, step: 1, mode: "slider" } } },
        { name: "port_y", default: 220, selector: { number: { min: 50, max: 300, step: 1, mode: "slider" } } },
      ],
      computeLabel: field => labels[field.name],
      computeHelper: field => helpers[field.name],
    };
  }

  setConfig(config) {
    if (!config || typeof config !== "object") throw new Error("Kortets konfiguration mangler.");
    for (const key of ["image_media", "logo_media"]) {
      const media = config[key];
      if (media != null && (typeof media !== "object" || typeof media.media_content_id !== "string" || !media.media_content_id.startsWith("media-source://"))) {
        throw new Error(`${key} skal være et billede valgt fra Home Assistants medier.`);
      }
    }
    for (const [key, min, max] of [["port_x", 130, 930], ["port_y", 50, 300], ["car_size", 50, 150]]) {
      if (config[key] !== undefined && (!Number.isFinite(config[key]) || config[key] < min || config[key] > max)) {
        throw new Error(`${key} skal være mellem ${min} og ${max}.`);
      }
    }
    if (config.charger_side !== undefined && !["left", "right"].includes(config.charger_side)) {
      throw new Error("Ladestanderens side skal være left eller right.");
    }
    if (config.outline_style !== undefined && !["green", "white", "none"].includes(config.outline_style)) {
      throw new Error("Omrids skal være green, white eller none.");
    }
    if (config.charger_mode !== undefined && !["standard", "easee"].includes(config.charger_mode)) {
      throw new Error("Ladestandertype skal være standard eller easee.");
    }
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  connectedCallback() {
    this._resizeObserver.observe(this.shadowRoot.querySelector("svg"));
    this._render();
  }

  disconnectedCallback() {
    this._resizeObserver.disconnect();
    for (const field of ["image", "logo"]) this._clearMedia(field);
  }

  getCardSize() { return 7; }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }

  _clearMedia(field) {
    const media = this._media[field];
    clearTimeout(media.timer);
    media.generation++;
    media.id = undefined;
    media.url = "";
    media.loading = false;
    media.error = false;
  }

  _mediaUrl(field) {
    const media = this._media[field];
    const id = this._config[`use_${field}_media`] === false ? undefined : this._config[`${field}_media`]?.media_content_id;
    if (!id) {
      if (media.id) this._clearMedia(field);
      return typeof this._config[field] === "string" ? this._config[field].trim() : "";
    }
    if (media.id !== id) {
      this._clearMedia(field);
      media.id = id;
      this._loadMedia(field);
    }
    return media.url;
  }

  _loadMedia(field) {
    const media = this._media[field];
    const id = media.id;
    const generation = ++media.generation;
    media.loading = true;
    media.error = false;
    Promise.resolve()
      .then(() => this._hass.callWS({ type: "media_source/resolve_media", media_content_id: id }))
      .then(result => {
        if (typeof result?.url !== "string" || !result.url) throw new Error("Home Assistant returnerede ingen medieadresse.");
        return typeof this._hass.hassUrl === "function" ? this._hass.hassUrl(result.url) : result.url;
      })
      .then(url => {
        if (media.generation !== generation) return;
        media.url = url;
        media.loading = false;
        media.timer = setTimeout(() => this._loadMedia(field), MEDIA_REFRESH_MS);
        this._render();
      }, error => {
        if (media.generation !== generation) return;
        console.error(`HA CarChager ID: Kunne ikke hente ${field} fra medier.`, error);
        media.loading = false;
        media.error = true;
        media.timer = setTimeout(() => this._loadMedia(field), MEDIA_RETRY_MS);
        this._render();
      });
  }

  _state(entity) {
    const value = entity && this._hass?.states?.[entity]?.state;
    if (value === undefined || value === null) return null;
    const state = String(value).trim().toLowerCase();
    return !state || state === "unknown" || state === "unavailable" ? null : state;
  }

  _format(entity) {
    const state = entity && this._hass?.states?.[entity];
    if (!state || this._state(entity) === null) return "Ukendt";
    return typeof this._hass.formatEntityState === "function"
      ? this._hass.formatEntityState(state)
      : `${state.state}${state.attributes?.unit_of_measurement ? ` ${state.attributes.unit_of_measurement}` : ""}`;
  }

  _render() {
    if (!this._config || !this._hass) return;
    const config = this._config;
    const root = this.shadowRoot;
    const visual = root.querySelector(".visual");
    const connectionState = this._state(config.connection_entity);
    const carConnected = ["on", "true"].includes(connectionState) ? true : ["off", "false"].includes(connectionState) ? false : null;
    const chargingState = this._state(config.charger_entity);
    const easee = config.charger_mode === "easee";
    const chargerConnected = chargingState === "disconnected" ? false : EASEE_CONNECTED_STATES.has(chargingState) ? true : null;
    const connected = !easee ? carConnected
      : carConnected === false || chargerConnected === false ? false
      : carConnected === true && chargerConnected === true ? true
      : null;
    const desired = typeof config.charging_state === "string" ? config.charging_state.trim().toLowerCase() : "";
    const charging = easee ? chargingState === "charging"
      : chargingState !== null && (desired ? chargingState === desired : ["charging", "on", "true"].includes(chargingState));
    const active = connected === true && charging;
    visual.classList.toggle("active", active);
    visual.classList.toggle("not-connected", connected !== true);
    visual.classList.toggle("no-outline", config.outline_style === "none");
    root.querySelector(".outline-color").setAttribute("flood-color", config.outline_style === "white" ? "#ffffff" : "#66eea2");
    const image = root.querySelector(".car-image");
    const imageUrl = this._mediaUrl("image");
    if (image.getAttribute("href") !== (imageUrl || null)) {
      this._imageFailed = false;
      const outline = root.querySelector(".car-outline");
      if (imageUrl) {
        image.setAttribute("href", imageUrl);
        outline.setAttribute("href", imageUrl);
      } else {
        image.removeAttribute("href");
        outline.removeAttribute("href");
      }
    }
    const logo = root.querySelector(".logo");
    const logoUrl = this._mediaUrl("logo");
    if (logo.getAttribute("src") !== (logoUrl || null)) {
      this._logoFailed = false;
      if (logoUrl) logo.setAttribute("src", logoUrl);
      else logo.removeAttribute("src");
    }
    logo.hidden = !logoUrl || this._logoFailed;
    root.querySelector(".heading").classList.toggle("has-logo", !logo.hidden);
    visual.classList.toggle("no-image", !imageUrl || this._imageFailed);
    root.querySelector("h2").textContent = config.name || "Min elbil";
    root.querySelector(".connection").textContent = connected === true ? "Forbundet til lader" : connected === false ? "Ikke forbundet til lader" : "Forbindelse ukendt";
    const chargerStatus = root.querySelector(".charger-state");
    chargerStatus.hidden = !easee;
    const chargerConnection = chargerConnected === true ? "Bil tilsluttet" : chargerConnected === false ? "Ingen bil tilsluttet" : "Tilslutning ukendt";
    chargerStatus.textContent = easee ? `Lader: ${chargerConnection} · ${this._format(config.charger_entity)}` : "";
    root.querySelector(".status").textContent = connected === false ? "Ikke tilsluttet" : connected === null ? "Forbindelse ukendt" : chargingState === null ? "Ladestatus ukendt" : easee ? this._format(config.charger_entity) : active ? "Oplader" : "Oplader ikke";
    const imageMessage = root.querySelector(".missing-image");
    imageMessage.style.display = imageUrl && !this._imageFailed ? "none" : "";
    imageMessage.textContent = this._media.image.loading ? "Henter bilbillede fra medier" : this._imageFailed || this._media.image.error ? "Bilbilledet kunne ikke indlæses" : "Vælg et bilbillede i kortets indstillinger";
    const batteryState = this._state(config.battery_entity);
    const battery = batteryState === null ? NaN : Number(batteryState);
    const validBattery = Number.isFinite(battery) && battery >= 0 && battery <= 100;
    const batteryText = validBattery ? `${battery} %` : "Ukendt";
    root.querySelector(".battery-value").textContent = batteryText;
    root.querySelector(".battery-label").textContent = validBattery ? `${battery} %` : "—";
    root.querySelector(".battery-fill").setAttribute("width", String(validBattery ? 348 * battery / 100 : 0));
    for (const [selector, entity] of [[".range", config.range_entity], [".power", config.power_entity], [".time", config.time_entity]]) {
      const element = root.querySelector(selector);
      element.hidden = !entity;
      if (entity) element.querySelector("strong").textContent = this._format(entity);
    }
    const warning = root.querySelector(".warning");
    const missing = [];
    if (!config.connection_entity) missing.push("bilens forbindelses-entitet");
    if (!config.charger_entity) missing.push("laderens status-entitet");
    const warnings = [];
    if (missing.length) warnings.push(`Vælg ${missing.join(" og ")} i kortets indstillinger.`);
    if (this._logoFailed) warnings.push("Logoet kunne ikke indlæses. Kontrollér adressen i kortets indstillinger.");
    if (this._media.image.error) warnings.push("Bilbilledet kunne ikke hentes fra medier. Prøver igen om et minut.");
    if (this._media.logo.error) warnings.push("Logoet kunne ikke hentes fra medier. Prøver igen om et minut.");
    warning.hidden = warnings.length === 0;
    warning.textContent = warnings.join(" ");
    const right = config.charger_side === "right";
    const carCenterX = right ? 485 : 515;
    const carScale = (config.car_size ?? 120) / 100;
    const x = Math.max(15, Math.min(985, carCenterX + ((config.port_x ?? 245) - 500) * carScale));
    const y = Math.max(15, Math.min(445, 300 + ((config.port_y ?? 220) - 300) * carScale));
    const carTransform = `translate(${carCenterX} 300) scale(${carScale}) translate(-500 -300)`;
    root.querySelectorAll(".car-image, .car-outline").forEach(element => element.setAttribute("transform", carTransform));
    const bounds = root.querySelector("ha-card").getBoundingClientRect();
    const sceneBounds = root.querySelector("svg").getBoundingClientRect();
    const scale = sceneBounds.width / 1000;
    const chargerX = scale > 0
      ? right ? (bounds.right - 15 - sceneBounds.left) / scale - 62 : (bounds.left + 15 - sceneBounds.left) / scale
      : right ? 923 : 15;
    const startX = chargerX + (right ? 6 : 56);
    const direction = right ? -1 : 1;
    const path = `M${startX} 195 C${startX + direction * 75} 195 ${x - direction * 75} ${y + 75} ${x} ${y}`;
    root.querySelectorAll(".cable").forEach(element => element.setAttribute("d", path));
    root.querySelector(".charger").setAttribute("transform", `translate(${chargerX - 95} 0)`);
    root.querySelector(".charger-label").setAttribute("x", String(chargerX + 31));
    root.querySelector(".port").setAttribute("transform", `translate(${x} ${y})`);
  }
}

customElements.define("ha-carchager-id", HACarChagerID);
window.customCards = window.customCards || [];
window.customCards.push({ type: "ha-carchager-id", name: "HA CarChager ID", description: "Bilens batteri og forbindelse til en fælles lader." });
