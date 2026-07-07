// Hocam PWA — Öğrenci detayı "Ödemeler" sekmesi.
// KURAL: "Tamamlanan ders" ile "ödenen/satılan ders" AYRI sayaçlardır.
// Ödeme = PAKET satışı; belirli derslere bağlı değildir.
import { el, icon } from "../ui.js";
import { hocamButton, hocamCard, rowDivider, sectionHeader, emptyState } from "../components.js";
import { money, Fmt } from "../format.js";
import { paymentsOf, totalCollected, paidLessonsCount, deletePayment } from "../models.js";
import { render } from "../app.js";
import { presentTakePayment } from "./take-payment.js";
import { closeOpenSwipe, makeSwipeRow } from "./swipe.js";

// Sayfalama durumu (render() tüm ağacı yeniden kurduğu için modül kapsamında tut).
const shownCount = new Map(); // studentId → gösterilecek ödeme sayısı
const PAGE = 10;
export function resetPaymentsPaging(studentId) { shownCount.delete(studentId); }
export function clearPaymentsPaging() { shownCount.clear(); }

export function paymentsTab(student) {
  const scroll = el("div", { class: "tab-scroll scroll-pad-bottom", dataset: { scroll: "payments-" + student.id } });

  // 1) Tahsilat kutusu (yeşil degrade)
  scroll.append(
    el("div", { class: "collect", style: "margin-top:8px" }, [
      el("div", { class: "collect-top" }, [
        icon("check", { size: 13, weight: 2.4, color: "var(--green)" }),
        el("span", {}, "Tahsil Edilen"),
      ]),
      el("div", { class: "collect-amount" }, money(totalCollected(student))),
      el("div", { class: "collect-sub" }, `${paidLessonsCount(student)} ders için ödeme alındı`),
    ])
  );

  // 2) "Ödeme Al" butonu
  scroll.append(
    el("div", { style: "margin:12px 20px 0" }, [
      hocamButton({ title: "Ödeme Al", iconName: "plus", kind: "primary", onClick: () => presentTakePayment(student) }),
    ])
  );

  // 3) Alınan ödemeler (tarih azalan)
  const payments = paymentsOf(student.id).slice().sort((a, b) => b.date - a.date);

  if (payments.length === 0) {
    scroll.append(
      el("div", { style: "padding-top:36px" }, [
        emptyState({
          iconName: "creditcard",
          title: "Henüz ödeme yok",
          message: "Paket satışı için 'Ödeme Al' de.",
        }),
      ])
    );
    return scroll;
  }

  const shown = shownCount.get(student.id) || PAGE;
  const visible = payments.slice(0, shown);

  scroll.append(el("div", { class: "group-header" }, [sectionHeader("Alınan Ödemeler")]));

  const rows = [];
  visible.forEach((p, i) => {
    if (i > 0) rows.push(rowDivider());
    // Satır (kaydırılabilir slide). Dokununca düzenle; kaydır → Düzenle / Geri Al (sil).
    const slide = el("div", { class: "pay-row", onClick: () => presentTakePayment(student, p) }, [
      el("div", { class: "pay-icon" }, [icon("check", { size: 16, weight: 2.4, color: "var(--green)" })]),
      el("div", { class: "pay-texts" }, [
        el("div", { class: "pay-amount" }, money(p.amount)),
        el("div", { class: "pay-sub" }, `${p.lessonCount} ders · ${Fmt.long(new Date(p.date))}`),
      ]),
      el("span", { class: "pay-chev" }, [icon("chevron-right", { size: 13, weight: 2.4, color: "var(--text3)" })]),
    ]);
    const editBtn = el("button", {
      class: "swipe-act edit",
      onClick: (e) => { e.stopPropagation(); closeOpenSwipe(); presentTakePayment(student, p); },
    }, [icon("pencil", { size: 18, weight: 2, color: "#fff" }), el("span", {}, "Düzenle")]);
    const delBtn = el("button", {
      class: "swipe-act danger",
      onClick: (e) => { e.stopPropagation(); closeOpenSwipe(); deletePayment(p.id); },
    }, [icon("undo", { size: 18, weight: 2, color: "#fff" }), el("span", {}, "Geri Al")]);
    rows.push(makeSwipeRow(slide, [editBtn, delBtn]));
  });
  scroll.append(hocamCard(rows));

  // 4) Daha fazla göster
  if (shown < payments.length) {
    scroll.append(
      el("div", { style: "margin:4px 20px 0" }, [
        hocamButton({
          title: "Daha fazla göster",
          kind: "tint",
          onClick: () => { shownCount.set(student.id, shown + PAGE); render(); },
        }),
      ])
    );
  }

  return scroll;
}
