// Hocam PWA — Öğrenci Detay kabuğu (StudentDetailView.swift ile BİREBİR).
// Üstte sabit büyük ad + özet + SegmentedTabs; altta seçili sekmeye göre
// kendi içinde kaydırılan içerik (Dersler / Ödemeler / Bilgi).
import { registerScreen, nav } from "../app.js";
import { el, icon } from "../ui.js";
import { studentById, completedCount } from "../models.js";
import { money } from "../format.js";
import { segmentedTabs } from "../components.js";
import { lessonsTab, resetLessonsPaging } from "./lessons-tab.js";
import { paymentsTab, resetPaymentsPaging } from "./payments-tab.js";
import { infoTab } from "./info-tab.js";

// Swift'te sekme görünümü @State ile yeniden kurulur → visibleCount 10'a döner.
// Web'de render() modül durumunu korur; bu yüzden YENİ mount (navigasyon veya sekme değişimi)
// olduğunda sayfalamayı sıfırla. Salt yeniden çizimlerde (aynı anahtar) korunur.
let lastMountKey = null;

registerScreen("student-detail", (params) => {
  const student = studentById(params.studentId);
  if (!student) return el("div", { class: "screen" });

  const tab = params.tab || 0;

  const mountKey = params.studentId + ":" + tab;
  if (mountKey !== lastMountKey) {
    resetLessonsPaging(params.studentId);
    resetPaymentsPaging(params.studentId);
    lastMountKey = mountKey;
  }

  // Geri barı: "< Hocam" (yeşil pill) → NavigationStack'i pop et.
  const backbar = el("div", { class: "backbar" }, [
    el("button", { class: "back-btn", onClick: () => nav.back() }, [
      icon("chevron-left", { size: 17, weight: 2.6, color: "var(--green)" }),
      el("span", {}, "Hocam"),
    ]),
  ]);

  // Sabit başlık: büyük ad + özet (Swift: VStack spacing 5, üst 4, yatay 20).
  const head = el("div", {}, [
    el("div", { class: "detail-name" }, student.name),
    el("div", { class: "detail-sub" },
      `${completedCount(student)} tamamlanan ders · ${money(student.fee)} / ders`),
  ]);

  // SegmentedTabs (üst 18 / alt 6).
  const tabs = el("div", { style: "padding-top:18px;padding-bottom:6px" }, [
    segmentedTabs(["Dersler", "Ödemeler", "Bilgi"], tab,
      (i) => nav.replaceTop("student-detail", { studentId: params.studentId, tab: i })),
  ]);

  // Sekme içeriği kalan yüksekliği doldurur; her sekme kendi kaydırılabilir öğesini döner.
  const content =
    tab === 1 ? paymentsTab(student) :
    tab === 2 ? infoTab(student) :
    lessonsTab(student);

  const contentWrap = el("div", {
    style: "flex:1;min-height:0;display:flex;flex-direction:column",
  }, [content]);

  return el("div", { class: "screen" }, [backbar, head, tabs, contentWrap]);
});
