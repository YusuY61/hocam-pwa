// Hocam PWA — Ayarlar sheet'i (SettingsView). NAV-style başlık (Vazgeç/Kaydet değil).
// KONUMLAR: kayıtlı konumları yeniden adlandır (blur'da) / ekle. GENEL: Koç adı · Para birimi (salt-okunur).
import { el, icon, clear } from "../ui.js";
import { sheet, render } from "../app.js";
import { hocamCard, rowDivider } from "../components.js";
import { sortedLocations, renameLocation, addLocation, deleteLocation, coachName, setCoachName } from "../models.js";
import { exportBackup, importBackup } from "../backup.js";
import { closeOpenSwipe, makeSwipeRow } from "./swipe.js";

// Sürükleme tutamacı — SF Symbols "line.3.horizontal" (üç yatay çizgi).
function grip() {
  return el("span", {
    class: "grip",
    html: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="display:block"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  });
}

// "Konum Ekle" iOS uyarısı — body'ye eklenen animasyonlu overlay.
function showAddLocationAlert() {
  let name = "";
  const overlay = el("div", { class: "alert-overlay" });
  const close = () => { overlay.classList.remove("open"); setTimeout(() => overlay.remove(), 200); };
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });

  const input = el("input", {
    class: "alert-input", type: "text", placeholder: "Konum adı",
    oninput: (e) => { name = e.target.value; },
  });
  const commit = () => { const t = name.trim(); close(); if (t) addLocation(t); };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } });

  overlay.append(el("div", { class: "alert-box" }, [
    el("div", { class: "alert-main" }, [
      el("div", { class: "alert-title" }, "Konum Ekle"),
      el("div", { class: "alert-msg" }, "Yeni konum adını yaz."),
      input,
    ]),
    el("div", { class: "alert-actions" }, [
      el("button", { onClick: close }, "Vazgeç"),
      el("button", { onClick: commit }, "Ekle"),
    ]),
  ]));
  document.body.appendChild(overlay);
  requestAnimationFrame(() => { overlay.classList.add("open"); input.focus(); });
}

export function presentSettings() {
  sheet.present(() => {
    const root = el("div", { class: "sheet-content" });
    const grabber = el("div", { class: "sheet-grabber" });

    // NAV bar: geri butonu ("< Hocam") + ortalı "Ayarlar" başlığı.
    const navBar = el("div", { class: "nav-bar" }, [
      el("button", { class: "back-btn", onClick: () => sheet.dismiss() }, [
        icon("chevron-left", { size: 17, weight: 2.4, color: "var(--green)" }),
        "Hocam",
      ]),
      el("div", { class: "nav-title" }, "Ayarlar"),
    ]);

    const body = el("div", { class: "sheet-body", dataset: { scroll: "settings" } });

    function draw() {
      clear(root);

      // 1) KONUMLAR
      const locs = sortedLocations();
      const locChildren = [];
      locs.forEach((loc) => {
        const input = el("input", {
          type: "text",
          value: loc.name,
          // Blur'da (onChange) yeniden adlandır — global render sheet'i tazeler (açık kalır).
          onChange: (e) => renameLocation(loc.id, e.target.value),
        });
        const rowEl = el("div", { class: "set-loc-row" }, [grip(), input]);
        // Kaydır → Sil (Swift LocationEditRow .swipeActions).
        const silBtn = el("button", {
          class: "swipe-act danger",
          onClick: (e) => { e.stopPropagation(); closeOpenSwipe(); deleteLocation(loc.id); },
        }, [icon("trash", { size: 18, weight: 2, color: "#fff" }), el("span", {}, "Sil")]);
        locChildren.push(makeSwipeRow(rowEl, [silBtn]));
        locChildren.push(rowDivider());
      });
      // "Konum Ekle" satırı (yeşil, + ikon).
      locChildren.push(el("button", {
        class: "set-add",
        onClick: () => showAddLocationAlert(),
      }, [icon("plus", { size: 17, weight: 2.4, color: "var(--green)" }), "Konum Ekle"]));

      const locationsSection = el("div", { style: "display:flex;flex-direction:column" }, [
        el("div", { class: "set-header" }, "KONUMLAR"),
        hocamCard(locChildren),
        el("div", { class: "set-footer" },
          "Ders eklerken konumlar bu listeden seçilir. Yeni bir konum yazdığında otomatik buraya kaydedilir."),
      ]);

      // 2) GENEL
      const coachInput = el("input", {
        type: "text",
        value: coachName(),
        onChange: (e) => setCoachName(e.target.value),
      });
      const generalSection = el("div", { style: "display:flex;flex-direction:column" }, [
        el("div", { class: "set-header" }, "GENEL"),
        hocamCard([
          el("div", { class: "set-row" }, [el("span", { class: "lbl" }, "Koç adı"), coachInput]),
          rowDivider(),
          el("div", { class: "set-row" }, [
            el("span", { class: "lbl" }, "Para birimi"),
            el("span", { class: "ro" }, "₺ (TL)"),
          ]),
        ]),
      ]);

      // 3) YEDEKLEME (web'e özel — verini JSON olarak indir/geri yükle)
      const backupSection = el("div", { style: "display:flex;flex-direction:column" }, [
        el("div", { class: "set-header" }, "YEDEKLEME"),
        hocamCard([
          el("button", { class: "set-add", onClick: () => exportBackup() },
            [icon("download", { size: 18, weight: 2.2, color: "var(--green)" }), "Yedeği Dışa Aktar"]),
          rowDivider(),
          el("button", { class: "set-add", onClick: () => importBackup(render) },
            [icon("upload", { size: 18, weight: 2.2, color: "var(--green)" }), "Yedekten Geri Yükle"]),
        ]),
        el("div", { class: "set-footer" },
          "Tüm veri cihazında saklanır. Dışa aktarıp yedekle; başka cihaza taşımak için geri yükle."),
      ]);

      clear(body);
      body.append(locationsSection, generalSection, backupSection);

      root.append(grabber, navBar, body);
    }

    draw();
    return root;
  });
}
