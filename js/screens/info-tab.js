// Hocam PWA — öğrenci detay → Bilgi sekmesi (Swift: InfoTabView ile BİREBİR).
import { el, icon } from "../ui.js";
import { nav } from "../app.js";
import { hocamButton, rowDivider, sectionHeader, fieldGroup, fieldRow, confirmSheet } from "../components.js";
import { money } from "../format.js";
import {
  sortedParents, completedCount, totalCollected, deleteStudent,
} from "../models.js";
import { presentStudentForm } from "./student-form.js";

// Standart sağ değer metni (17, text).
function value(text) {
  return el("span", { style: "font-size:17px;color:var(--text)" }, text);
}

// Telefon → tel: bağlantısı: baştaki + korunur, sonra yalnız rakamlar.
// Numara beyaz (17), sağda yeşil telefon ikonu.
function phoneLink(phone) {
  const raw = phone.trim();
  const digits = raw.replace(/\D/g, "");
  if (!digits) return value(phone); // rakamsız telefon → düz metin (Swift telURL nil döner)
  const sanitized = raw.startsWith("+") ? "+" + digits : digits;
  return el("a", { href: "tel:" + sanitized, style: "display:flex;align-items:center;gap:8px" }, [
    el("span", { style: "font-size:17px;color:var(--text)" }, phone),
    icon("phone-fill", { size: 14, color: "var(--green)" }),
  ]);
}

// Bölüm: başlık (grouped, 20 yatay) + 20pt içe çekilmiş alan grubu.
function section(title, group) {
  return el("div", { class: "vstack", style: "gap:8px" }, [
    el("div", { class: "group-header", style: "padding:0" }, [sectionHeader(title)]),
    el("div", { style: "padding:0 20px" }, [group]),
  ]);
}

export function infoTab(student) {
  const blocks = [];

  // 1) Öğrenci
  blocks.push(section("Öğrenci", fieldGroup([
    fieldRow("Ad Soyad", value(student.name)),
    rowDivider(15),
    fieldRow("Yaş", value(student.age != null ? String(student.age) : "—")),
  ])));

  // 2) Veliler (yalnızca veli varsa)
  const parents = sortedParents(student);
  if (parents.length > 0) {
    const stack = el("div", { class: "vstack", style: "gap:12px" },
      parents.map((p) => {
        const rows = [fieldRow("Ad Soyad", value(p.name && p.name.trim() ? p.name : "—"))];
        if (p.phone && p.phone.trim()) {
          rows.push(rowDivider(15));
          rows.push(fieldRow("Telefon", phoneLink(p.phone)));
        }
        return fieldGroup(rows);
      }));
    blocks.push(section("Veliler", stack));
  }

  // 3) Ücret & Özet
  blocks.push(section("Ücret & Özet", fieldGroup([
    fieldRow("Ders ücreti", value(money(student.fee))),
    rowDivider(15),
    fieldRow("Tamamlanan ders", value(String(completedCount(student)))),
    rowDivider(15),
    fieldRow("Tahsil edilen", el("span", { style: "font-size:17px;color:var(--green)" }, money(totalCollected(student)))),
  ])));

  // 4) Butonlar (Düzenle / Öğrenciyi Sil)
  function confirmDelete() {
    confirmSheet({
      title: "Öğrenciyi sil?",
      message: "Bu öğrencinin tüm dersleri ve ödemeleri de silinecek. Bu işlem geri alınamaz.",
      confirmTitle: "Sil",
      onConfirm: () => { deleteStudent(student.id); nav.back(); },
    });
  }
  blocks.push(el("div", { class: "vstack", style: "padding:4px 20px 0;gap:10px" }, [
    hocamButton({ title: "Düzenle", iconName: "pencil", kind: "gray", onClick: () => presentStudentForm(student) }),
    hocamButton({ title: "Öğrenciyi Sil", iconName: "trash", kind: "destructive", onClick: confirmDelete }),
  ]));

  return el("div", {
    class: "tab-scroll",
    dataset: { scroll: "info-" + student.id },
    style: "padding-top:16px;padding-bottom:24px",
  }, [
    el("div", { style: "display:flex;flex-direction:column;gap:20px" }, blocks),
  ]);
}
