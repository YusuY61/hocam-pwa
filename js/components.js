// Hocam PWA — ortak bileşenler (DESIGN-TOKENS ile BİREBİR). Stiller components.css'te.
import { el, icon } from "./ui.js";

// ---- Butonlar (yükseklik 50 / tint 44, radius 14, 17/600) ----
export function hocamButton({ title, iconName, kind = "primary", enabled = true, onClick }) {
  const children = [];
  if (iconName) children.push(icon(iconName, { size: 17, weight: 2.4 }));
  children.push(el("span", {}, title));
  const b = el("button", { class: `btn btn-${kind}`, onClick: enabled ? onClick : null }, children);
  if (!enabled) { b.disabled = true; b.classList.add("btn-disabled"); }
  return b;
}

// ---- Kart + satır ayracı ----
export function hocamCard(children) { return el("div", { class: "card" }, children); }
export function rowDivider(leading = 0) {
  return el("div", { class: "row-divider", style: leading ? `padding-left:${leading}px` : "" }, [el("i")]);
}

// ---- Bölüm başlıkları ----
export function sectionHeader(title, trailing) {
  return el("div", { class: "section-header" }, [
    el("span", { class: "sh-title" }, title.toLocaleUpperCase("tr-TR")),
    trailing != null ? el("span", { class: "sh-trailing" }, String(trailing)) : null,
  ]);
}
export function sheetSectionHeader(title) {
  return el("div", { class: "sheet-section-header" }, title.toLocaleUpperCase("tr-TR"));
}

// ---- Rozet ----
export function badge(text, tone = "green") {
  return el("span", { class: `badge badge-${tone}` }, text);
}

// ---- Tamamlandı kutucuğu (30pt) ----
export function checkCircle(isOn, onClick) {
  const c = el("button", { class: `checkcircle${isOn ? " on" : ""}`, onClick }, isOn ? [icon("check", { size: 16, weight: 3, color: "var(--green-ink)" })] : []);
  return c;
}

// ---- Avatar ----
export function avatar(initial, size = 42) {
  return el("div", { class: "avatar", style: `width:${size}px;height:${size}px` }, initial);
}

// ---- Segmented ----
export function segmentedTabs(titles, selected, onSelect) {
  return el("div", { class: "segmented" },
    titles.map((t, i) => el("button", {
      class: `seg-item${i === selected ? " sel" : ""}`,
      onClick: () => onSelect(i),
    }, t)));
}

// ---- Stepper (− değer +) ----
export function stepper(value, onChange, min = 1, max = 99) {
  const dec = el("button", { class: "step-btn", onClick: () => value > min && onChange(value - 1) }, [icon("minus", { size: 18, weight: 2.6 })]);
  const inc = el("button", { class: "step-btn", onClick: () => value < max && onChange(value + 1) }, [icon("plus", { size: 18, weight: 2.6 })]);
  if (value <= min) dec.classList.add("dim");
  if (value >= max) inc.classList.add("dim");
  return el("div", { class: "stepper" }, [dec, el("span", { class: "step-val tabular" }, String(value)), inc]);
}

// ---- Boş durum ----
export function emptyState({ iconName, title, message, actionTitle, actionIcon, onAction }) {
  return el("div", { class: "empty-state" }, [
    el("div", { class: "empty-icon" }, [icon(iconName, { size: 32, weight: 2, color: "var(--green)" })]),
    el("div", { class: "empty-texts" }, [
      el("div", { class: "empty-title" }, title),
      el("div", { class: "empty-msg" }, message),
    ]),
    actionTitle ? el("div", { style: "max-width:260px;width:100%;padding-top:4px" }, [
      hocamButton({ title: actionTitle, iconName: actionIcon, kind: "primary", onClick: onAction }),
    ]) : null,
  ]);
}

// ---- Üst bar yuvarlak buton (38pt) ----
export function navCircleButton(iconName, { tint = "var(--text)", onClick }) {
  return el("button", { class: "navcircle", onClick }, [icon(iconName, { size: 18, weight: 2.2, color: tint })]);
}

// ---- Sheet başlığı (Vazgeç / başlık / Kaydet) ----
export function sheetHeader({ title, saveTitle = "Kaydet", saveEnabled = true, onCancel, onSave }) {
  return el("div", { class: "sheet-header" }, [
    el("button", { class: "sh-cancel", onClick: onCancel }, "Vazgeç"),
    el("div", { class: "sh-title-c" }, title),
    el("button", { class: `sh-save${saveEnabled ? "" : " disabled"}`, onClick: saveEnabled ? onSave : null }, saveTitle),
  ]);
}

// ---- Onay/bilgi eylem sayfası (iOS confirmationDialog / alert) ----
// destructive=false → eylem yeşil (yıkıcı değil). cancel=false → yalnız tek buton (bilgi/alert).
export function confirmSheet({ title, message, confirmTitle = "Sil", destructive = true, cancel = true, onConfirm }) {
  const overlay = el("div", { class: "confirm-overlay" });
  const close = () => { overlay.classList.remove("open"); setTimeout(() => overlay.remove(), 300); }; // çıkış animasyonu
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  const group = el("div", { class: "confirm-group" }, [
    (title || message) ? el("div", { class: "confirm-head" }, [
      title ? el("div", { class: "confirm-title" }, title) : null,
      message ? el("div", { class: "confirm-msg" }, message) : null,
    ]) : null,
    el("button", { class: "confirm-action" + (destructive ? "" : " safe"), onClick: () => { close(); if (onConfirm) onConfirm(); } }, confirmTitle),
  ]);
  overlay.append(group);
  if (cancel) overlay.append(el("button", { class: "confirm-cancel", onClick: close }, "Vazgeç"));
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("open")); // giriş animasyonu
}

// ---- Tarih/Saat seçici çipi (iOS DatePicker karşılığı) ----
// Gri pill; dokununca ÖZEL iOS seçici (grafik takvim / tekerlek) açılır — bkz. screens/pickers.js.
export function pickerChip(text, onClick) {
  return el("button", { class: "datechip", type: "button", onClick }, [el("span", { class: "dc-text" }, text)]);
}

// ---- Form grubu / satır ----
export function fieldGroup(children) { return el("div", { class: "field-group" }, children); }
export function fieldRow(label, trailing) {
  return el("div", { class: "field-row" }, [
    el("span", { class: "fr-label" }, label),
    el("div", { class: "fr-trailing" }, [].concat(trailing)),
  ]);
}
export function fieldCaption(text) { return el("div", { class: "field-caption" }, text); }
