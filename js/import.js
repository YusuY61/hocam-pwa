// Hocam PWA — geçmiş veri içe aktarımı (Tan + Ali Parlak). Tek sefer (flag korumalı).
import { store, uid } from "./store.js";
import { parseDMY } from "./format.js";

export function importHistoricalIfNeeded() {
  if (store.state.flags.didImportHistorical) return;
  importTan();
  importAli();
  store.state.flags.didImportHistorical = true;
  store.commit();
}

function addStudent(name, fee) {
  const s = { id: uid(), name, age: null, fee, createdAt: Date.now(), parents: [] };
  store.state.students.push(s);
  return s;
}
function addLesson(dateStr, student) {
  const base = parseDMY(dateStr);
  const start = new Date(base); start.setHours(17, 0, 0, 0);
  const end = new Date(base); end.setHours(18, 0, 0, 0);
  store.state.lessons.push({
    id: uid(), studentId: student.id, startsAt: start.getTime(), endsAt: end.getTime(),
    location: "", note: null, isCompleted: true, isCanceled: false, canceledAt: null, createdAt: Date.now(),
  });
}
function addPayment(dateStr, count, unitFee, student) {
  store.state.payments.push({
    id: uid(), studentId: student.id, date: parseDMY(dateStr).getTime(),
    lessonCount: count, unitFee, fieldFee: 0, amount: count * unitFee, createdAt: Date.now(),
  });
}

function importTan() {
  const tan = addStudent("Tan", 1200);
  [
    "06.01.2026", "08.01.2026", "15.01.2026", "20.01.2026", "29.01.2026",
    "09.02.2026", "12.02.2026", "19.02.2026", "05.03.2026", "10.03.2026",
    "12.03.2026", "23.03.2026", "24.03.2026", "17.04.2026", "24.04.2026",
    "30.04.2026", "08.05.2026", "13.05.2026", "18.05.2026", "21.05.2026",
    "22.05.2026", "04.06.2026", "11.06.2026", "15.06.2026", "25.06.2026", "30.06.2026",
  ].forEach((d) => addLesson(d, tan));
  addPayment("10.03.2026", 10, 1200, tan);
  addPayment("21.05.2026", 10, 1200, tan);
  addPayment("30.06.2026", 6, 1200, tan);
}

function importAli() {
  const ali = addStudent("Ali Parlak", 1500);
  [
    "18.11.2025", "20.11.2025", "25.11.2025", "02.12.2025", "04.12.2025",
    "09.12.2025", "16.12.2025", "18.12.2025", "25.12.2025", "06.01.2026",
    "08.01.2026", "13.01.2026", "15.01.2026", "20.01.2026", "22.01.2026",
    "27.01.2026", "10.02.2026", "19.02.2026", "24.02.2026", "05.03.2026",
    "29.06.2026", "01.07.2026", "03.07.2026",
  ].forEach((d) => addLesson(d, ali));
  addPayment("06.01.2026", 10, 1300, ali);
  addPayment("05.03.2026", 10, 1300, ali);
}
