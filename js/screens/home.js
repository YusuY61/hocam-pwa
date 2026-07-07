// Hocam PWA — Ana ekran (HomeView.swift ile BİREBİR).
// Başlık = koç adı, öğrenci listesi, aylık takvim, seçili gün paneli.
import { el, icon } from "../ui.js";
import { registerScreen, nav, render } from "../app.js";
import {
  hocamCard, rowDivider, sectionHeader, avatar, emptyState, navCircleButton,
} from "../components.js";
import { Fmt, Cal, WEEKDAY_SYMBOLS } from "../format.js";
import {
  coachName, weekLessonCount, students, initial, completedCount,
  lessonDaySet, lessonsOnDay, studentById,
} from "../models.js";
import { presentSettings } from "./settings.js";
import { presentStudentForm } from "./student-form.js";
import { reminderBanner } from "../notify.js";
import { isQA } from "../seed.js";
import { clearLessonsPaging } from "./lessons-tab.js";
import { clearPaymentsPaging } from "./payments-tab.js";

// ---- Modül durumu (yeniden çizimde korunur) ----
let displayedMonth = Cal.firstOfMonth(new Date());
let selectedDate = Cal.startOfDay(new Date());

function shiftMonth(delta) {
  displayedMonth = Cal.firstOfMonth(Cal.addMonths(displayedMonth, delta));
  render();
}
function selectDay(dayStart) {
  selectedDate = dayStart;
  render();
}

// ---- Üst bar (⚙ … +) ----
function topbar() {
  return el("div", { class: "topbar" }, [
    navCircleButton("gear", { onClick: () => presentSettings() }),
    navCircleButton("plus", { tint: "var(--green)", onClick: () => presentStudentForm() }),
  ]);
}

// ---- Başlık bloğu ----
function titleBlock(hasStudents) {
  const children = [el("div", { class: "big-title" }, coachName())];
  if (hasStudents) {
    children.push(el("div", { class: "summary" },
      `${students().length} öğrenci · bu hafta ${weekLessonCount()} ders`));
  }
  return el("div", { style: "padding:0 20px" }, children);
}

// ---- Öğrenci bölümü ----
function studentSection() {
  const list = students();
  const rows = [];
  list.forEach((s, i) => {
    rows.push(el("button", {
      class: "st-row",
      onClick: () => nav.push("student-detail", { studentId: s.id }),
    }, [
      avatar(initial(s)),
      el("div", { class: "st-texts" }, [
        el("div", { class: "st-name" }, s.name),
        el("div", { class: "st-sub" }, `${completedCount(s)} ders`),
      ]),
      el("span", { class: "st-chev" }, [icon("chevron-right", { size: 14, weight: 2.4, color: "var(--text3)" })]),
    ]));
    if (i !== list.length - 1) rows.push(rowDivider(68));
  });

  return el("div", {}, [
    el("div", { style: "padding:14px 0 10px" }, [sectionHeader("Öğrenci")]),
    el("div", { style: "padding:0 20px" }, [hocamCard(rows)]),
  ]);
}

// ---- Takvim bölümü ----
function calendarSection() {
  const daySet = lessonDaySet();
  const today = Cal.startOfDay(new Date());

  const head = el("div", { class: "cal-head" }, [
    el("div", { class: "cal-month" }, Fmt.monthYear(displayedMonth)),
    el("div", { class: "cal-navs" }, [
      el("button", { class: "cal-nav", onClick: () => shiftMonth(-1) },
        [icon("chevron-left", { size: 18, weight: 2.4, color: "var(--green)" })]),
      el("button", { class: "cal-nav", onClick: () => shiftMonth(1) },
        [icon("chevron-right", { size: 18, weight: 2.4, color: "var(--green)" })]),
    ]),
  ]);

  const weekdays = el("div", { class: "cal-weekdays" },
    WEEKDAY_SYMBOLS.map((sym) => el("div", { class: "cal-wd" }, sym)));

  const grid = el("div", { class: "cal-grid" }, Cal.monthGrid(displayedMonth).map((cell) => {
    const start = Cal.startOfDay(cell.date);
    const isSelected = Cal.isSameDay(cell.date, selectedDate);
    const isToday = Cal.isSameDay(cell.date, today);
    const hasLesson = daySet.has(start.getTime());

    const dayCls = "cal-day"
      + (!cell.inMonth ? " out" : "")
      + (isToday && !isSelected && cell.inMonth ? " today" : "");
    const wrapCls = "cal-daywrap"
      + (isSelected ? " sel" : "")
      + (isToday && !isSelected ? " today" : "");
    const dotCls = "cal-dot" + (hasLesson && !isSelected ? "" : " hidden");

    return el("div", { class: "cal-cell", onClick: () => selectDay(start) }, [
      el("div", { class: wrapCls }, [el("div", { class: dayCls }, Fmt.dayNumber(cell.date))]),
      el("div", { class: dotCls }),
    ]);
  }));

  return el("div", { style: "margin:22px 20px 0" }, [
    hocamCard([el("div", { class: "cal-inner" }, [head, weekdays, grid])]),
  ]);
}

// ---- Gün paneli bölümü ----
function dayPanelSection() {
  const dayLessons = lessonsOnDay(selectedDate);

  const head = el("div", { class: "dp-head" }, [
    el("div", { class: "dp-title" },
      `${Fmt.dayMonth(selectedDate)} · ${Fmt.weekdayLong(selectedDate)}`),
    el("div", { class: "dp-count" }, `${dayLessons.length} ders`),
  ]);

  let card;
  if (dayLessons.length === 0) {
    card = hocamCard([el("div", { class: "dp-empty" }, "Bu gün ders yok")]);
  } else {
    const rows = [];
    dayLessons.forEach((l, i) => {
      const s = studentById(l.studentId);
      rows.push(el("button", {
        class: "dp-row",
        onClick: () => nav.push("student-detail", { studentId: l.studentId }),
      }, [
        el("div", { class: "dp-time" }, [
          el("div", { class: "dp-start" }, Fmt.time(new Date(l.startsAt))),
          el("div", { class: "dp-end" }, Fmt.time(new Date(l.endsAt))),
        ]),
        el("div", { class: "dp-bar" }),
        el("div", { class: "dp-mid" }, [
          el("div", { class: "dp-name" }, s ? s.name : "—"),
          el("div", { class: "dp-loc" }, [
            icon("mappin", { size: 13, color: "var(--text2)" }),
            el("span", {}, l.location),
          ]),
        ]),
        el("span", { class: "dp-chev" }, [icon("chevron-right", { size: 14, weight: 2.4, color: "var(--text3)" })]),
      ]));
      if (i !== dayLessons.length - 1) rows.push(rowDivider());
    });
    card = hocamCard(rows);
  }

  return el("div", {}, [head, el("div", { style: "margin:0 20px" }, [card])]);
}

// ---- Ekran ----
function homeScreen() {
  // Ana ekrana dönüldüğünde detay sekmeleri "yıkılmış" sayılır → sayfalama 10'a döner (Swift @State gibi).
  clearLessonsPaging();
  clearPaymentsPaging();

  const hasStudents = students().length > 0;

  const inner = el("div", {}, [titleBlock(hasStudents)]);
  if (!hasStudents) {
    inner.append(el("div", { style: "padding-top:80px" }, [
      emptyState({
        iconName: "people",
        title: "Henüz öğrenci yok",
        message: "Sağ üstteki + ile öğrencini ekle. Öğrencilerin ve dersleri burada listelenecek.",
        actionTitle: "Öğrenci Ekle",
        actionIcon: "plus",
        onAction: () => presentStudentForm(),
      }),
    ]));
  } else {
    inner.append(studentSection(), calendarSection(), dayPanelSection());
  }

  const scroll = el("div", { class: "screen-scroll", dataset: { scroll: "home" }, style: "padding-bottom:30px" }, [
    topbar(),
  ]);
  // "Yarınki dersler" hatırlatma bandı (native 22:00 push'un web karşılığı).
  // QA modunda gizli tutulur → ana ekran native görüntüyle birebir kalır.
  if (!isQA() && hasStudents) {
    try {
      const banner = reminderBanner(render);
      if (banner) scroll.append(banner);
    } catch (_) { /* hatırlatma bandı hatası ana ekranı bozmamalı */ }
  }
  scroll.append(inner);
  return el("div", { class: "screen" }, [scroll]);
}

registerScreen("home", homeScreen);
