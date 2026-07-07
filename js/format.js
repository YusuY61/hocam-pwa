// Hocam PWA — tr_TR para/tarih biçimleri + Pazartesi başlayan takvim.
// Swift tarafındaki Money / DateFmt / AppCalendar ile BİREBİR.

const TR = "tr-TR";

// ---- Para: ₺, ondalıksız, binlik ayraç nokta → "₺1.500" ----
const moneyFmt = new Intl.NumberFormat(TR, { maximumFractionDigits: 0, minimumFractionDigits: 0 });
export function money(value) {
  const n = typeof value === "number" ? value : Number(value) || 0;
  return "₺" + moneyFmt.format(Math.round(n));
}

// ---- Tarih biçimleri ----
const fLong = new Intl.DateTimeFormat(TR, { day: "numeric", month: "long", year: "numeric" }); // 4 Temmuz 2026
const fShort = new Intl.DateTimeFormat(TR, { day: "numeric", month: "short" });                 // 4 Tem
const fWeekdayShort = new Intl.DateTimeFormat(TR, { weekday: "short" });                         // Cmt
const fWeekdayLong = new Intl.DateTimeFormat(TR, { weekday: "long" });                           // Cumartesi
const fMonthShort = new Intl.DateTimeFormat(TR, { month: "short" });                             // Tem
const fMonthYear = new Intl.DateTimeFormat(TR, { month: "long", year: "numeric" });              // Temmuz 2026
const fDayMonth = new Intl.DateTimeFormat(TR, { day: "numeric", month: "long" });                // 4 Temmuz

export const Fmt = {
  long: (d) => fLong.format(d),
  short: (d) => fShort.format(d),
  weekday: (d) => stripDot(fWeekdayShort.format(d)),
  weekdayLong: (d) => fWeekdayLong.format(d),
  time: (d) => timeHM(d),
  timeRange: (s, e) => `${timeHM(s)}–${timeHM(e)}`,
  dayNumber: (d) => String(d.getDate()),
  monthAbbrevUpper: (d) => stripDot(fMonthShort.format(d)).toLocaleUpperCase(TR),
  monthYear: (d) => fMonthYear.format(d),
  dayMonth: (d) => fDayMonth.format(d),
};

function timeHM(d) {
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}
function stripDot(s) { return s.replace(/\.$/, ""); } // "Cmt." → "Cmt"

// ---- Takvim: Pazartesi başlar ----
export const WEEKDAY_SYMBOLS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

export const Cal = {
  startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; },
  isSameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  },
  firstOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); },
  addMonths(d, n) { return new Date(d.getFullYear(), d.getMonth() + n, 1); },
  addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; },
  // Pazartesi = 0 ... Pazar = 6
  weekdayIndex(d) { return (d.getDay() + 6) % 7; },
  // 6x7 = 42 hücrelik ay grid'i (Pazartesi hizalı)
  monthGrid(monthDate) {
    const first = Cal.firstOfMonth(monthDate);
    const leading = Cal.weekdayIndex(first);
    const gridStart = Cal.addDays(first, -leading);
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const date = Cal.addDays(gridStart, i);
      cells.push({ date, inMonth: date.getMonth() === first.getMonth() && date.getFullYear() === first.getFullYear() });
    }
    return cells;
  },
  // Bir tarihin içinde bulunduğu haftanın (Pzt–Paz) [başlangıç, bitiş) aralığı
  weekInterval(d) {
    const start = Cal.startOfDay(Cal.addDays(d, -Cal.weekdayIndex(d)));
    const end = Cal.addDays(start, 7);
    return { start, end };
  },
};

// dd.MM.yyyy ayrıştırma (geçmiş veri içe aktarımı için)
export function parseDMY(s) {
  const [dd, mm, yyyy] = s.split(".").map(Number);
  return new Date(yyyy, mm - 1, dd);
}
