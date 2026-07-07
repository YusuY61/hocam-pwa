// Hocam PWA — DOM yardımcısı + ikonlar (SF Symbols'a yakın, stroke tabanlı).

/** Hyperscript: el("div", {class, style, onClick, html, ...attrs}, [children]) */
export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "style") { if (typeof v === "string") node.style.cssText = v; else Object.assign(node.style, v); }
    else if (k === "html") node.innerHTML = v;
    else if (k === "dataset") Object.assign(node.dataset, v);
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const c of [].concat(children)) {
    if (c == null || c === false || c === "") continue;
    node.appendChild(typeof c === "object" ? c : document.createTextNode(String(c)));
  }
  return node;
}

export function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); return node; }

// ---- İkonlar (24x24 viewBox) ----
const PATHS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  "chevron-right": '<path d="M9 6l6 6-6 6"/>',
  "chevron-left": '<path d="M15 6l-6 6 6 6"/>',
  gear: '<circle cx="12" cy="12" r="3.1"/><path d="M19.4 13a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 008 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H2a2 2 0 110-4h.09A1.65 1.65 0 004 8a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H8a1.65 1.65 0 001-1.51V2a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H22a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/>',
  mappin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0116 0z"/><circle cx="12" cy="10" r="2.6"/>',
  check: '<path d="M20 6.5L9.2 17.3 4 12.1"/>',
  "phone-fill": '<path d="M6.6 3h3.2l1.6 4-2 1.3a11 11 0 005.3 5.3l1.3-2 4 1.6v3.2a1.8 1.8 0 01-2 1.8A16.5 16.5 0 015 5a1.8 1.8 0 011.6-2z" fill="currentColor" stroke="none"/>',
  trash: '<path d="M4 6.5h16M9 6.5V4.5a1.5 1.5 0 011.5-1.5h3A1.5 1.5 0 0115 4.5v2M6.5 6.5L7.4 19a2 2 0 002 1.9h5.2a2 2 0 002-1.9l.9-12.5"/>',
  pencil: '<path d="M4 20l1-4L16.5 4.5a2 2 0 013 3L8 19l-4 1z"/>',
  undo: '<path d="M4 8h8a5 5 0 110 10H7M4 8l3.5-3.5M4 8l3.5 3.5"/>',
  download: '<path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5M4.5 20h15"/>',
  upload: '<path d="M12 20.5v-11M7.5 14l4.5-4.5 4.5 4.5M4.5 4h15"/>',
  calendar: '<rect x="4" y="5" width="16" height="16" rx="2.5"/><path d="M4 9.5h16M8 3.5v3M16 3.5v3"/>',
  people: '<circle cx="9" cy="9" r="3.2"/><path d="M3.5 20a5.5 5.5 0 0111 0M16 6.2a3.2 3.2 0 010 6M17.5 20a5.5 5.5 0 00-2-4.3"/>',
  creditcard: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M3 10h18"/>',
  note: '<rect x="5" y="4" width="14" height="16" rx="2.5"/><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4"/>',
  clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.5V12l3 2"/>',
  flag: '<path d="M6 21V4M6 4.5h11l-2 3.5 2 3.5H6"/>',
  checkseal: '<path d="M12 2.6l2.3 1.7 2.9-.2 1 2.7 2.4 1.6-.9 2.8.9 2.8-2.4 1.6-1 2.7-2.9-.2L12 21.4l-2.3-1.7-2.9.2-1-2.7-2.4-1.6.9-2.8-.9-2.8 2.4-1.6 1-2.7 2.9.2z"/><path d="M8.5 12l2.4 2.4 4.6-4.8"/>',
};

export function icon(name, { size = 20, weight = 2, color = "currentColor" } = {}) {
  const svg = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round" style="display:block">${PATHS[name] || ""}</svg>`;
  return el("span", { class: "icon", style: `display:inline-flex;color:${color}`, html: svg });
}
