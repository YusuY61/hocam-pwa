// Hocam PWA — iş mantığı (Swift model'i ile BİREBİR).
import { store, uid } from "./store.js";
import { Cal } from "./format.js";

const S = () => store.state;

// ---- Sorgular ----
export function students() { return [...S().students].sort((a, b) => a.createdAt - b.createdAt); }
export function studentById(id) { return S().students.find((s) => s.id === id); }
export function lessonsOf(studentId) { return S().lessons.filter((l) => l.studentId === studentId); }
export function paymentsOf(studentId) { return S().payments.filter((p) => p.studentId === studentId); }
export function allLessons() { return S().lessons; }
export function lessonById(id) { return S().lessons.find((l) => l.id === id); }
export function paymentById(id) { return S().payments.find((p) => p.id === id); }

export function initial(student) {
  const t = (student.name || "").trim();
  return (t[0] || "?").toLocaleUpperCase("tr-TR");
}
export function completedCount(student) {
  return lessonsOf(student.id).filter((l) => l.isCompleted && !l.isCanceled).length;
}
export function totalCollected(student) {
  return paymentsOf(student.id).reduce((a, p) => a + p.amount, 0);
}
export function paidLessonsCount(student) {
  return paymentsOf(student.id).reduce((a, p) => a + p.lessonCount, 0);
}
export function activeLessons(student) {
  return lessonsOf(student.id).filter((l) => !l.isCanceled);
}
export function sortedParents(student) {
  return [...(student.parents || [])].sort((a, b) => a.createdAt - b.createdAt);
}

// ---- Ders yardımcıları ----
export function isPlanned(lesson, now = Date.now()) {
  return lesson.startsAt > now && !lesson.isCompleted && !lesson.isCanceled;
}
export function hasNote(lesson) { return !!(lesson.note && lesson.note.trim()); }
export function displayIndexMap(studentId) {
  const active = lessonsOf(studentId).filter((l) => !l.isCanceled).sort((a, b) => a.startsAt - b.startsAt);
  const map = {};
  active.forEach((l, i) => (map[l.id] = i + 1));
  return map;
}

// ---- Ödeme yardımcıları ----
export function grossAmount(p) { return p.lessonCount * p.unitFee; }
export function fieldTotal(p) { return p.lessonCount * p.fieldFee; }

// ---- Ana ekran türetilenleri ----
export function coachName() { return S().settings.coachName || "Coach Semih"; }
export function weekLessonCount() {
  const { start, end } = Cal.weekInterval(new Date());
  const s = start.getTime(), e = end.getTime();
  return S().lessons.filter((l) => !l.isCanceled && l.startsAt >= s && l.startsAt < e).length;
}
export function lessonDaySet() {
  const set = new Set();
  S().lessons.filter((l) => !l.isCanceled).forEach((l) => set.add(Cal.startOfDay(new Date(l.startsAt)).getTime()));
  return set;
}
export function lessonsOnDay(dayDate) {
  return S().lessons
    .filter((l) => !l.isCanceled && Cal.isSameDay(new Date(l.startsAt), dayDate))
    .sort((a, b) => a.startsAt - b.startsAt);
}

// ---- Mutasyonlar ----
function mkParents(list) {
  return (list || [])
    .filter((p) => (p.name && p.name.trim()) || (p.phone && p.phone.trim()))
    .map((p) => ({ id: uid(), name: (p.name || "").trim(), phone: (p.phone || "").trim(), createdAt: Date.now() }));
}

export function addStudent({ name, age, fee, parents }) {
  const s = { id: uid(), name: name.trim(), age: age ?? null, fee, createdAt: Date.now(), parents: mkParents(parents) };
  S().students.push(s);
  store.commit();
  return s;
}
export function updateStudent(id, { name, age, fee, parents }) {
  const s = studentById(id); if (!s) return;
  s.name = name.trim(); s.age = age ?? null; s.fee = fee; s.parents = mkParents(parents);
  store.commit();
}
export function deleteStudent(id) {
  S().students = S().students.filter((s) => s.id !== id);
  S().lessons = S().lessons.filter((l) => l.studentId !== id);
  S().payments = S().payments.filter((p) => p.studentId !== id);
  store.commit();
}

export function addLesson({ studentId, startsAt, endsAt, location, note }) {
  S().lessons.push({ id: uid(), studentId, startsAt, endsAt, location, note: note || null, isCompleted: false, isCanceled: false, canceledAt: null, createdAt: Date.now() });
  markLocationUsed(location);
  store.commit();
}
export function updateLesson(id, { startsAt, endsAt, location, note }) {
  const l = lessonById(id); if (!l) return;
  l.startsAt = startsAt; l.endsAt = endsAt; l.location = location; l.note = note || null;
  markLocationUsed(location);
  store.commit();
}
export function toggleComplete(id) { const l = lessonById(id); if (l) { l.isCompleted = !l.isCompleted; store.commit(); } }
export function cancelLesson(id) { const l = lessonById(id); if (l) { l.isCanceled = true; l.canceledAt = Date.now(); store.commit(); } }
export function restoreLesson(id) { const l = lessonById(id); if (l) { l.isCanceled = false; l.canceledAt = null; store.commit(); } }

export function addPayment({ studentId, date, lessonCount, unitFee, fieldFee }) {
  const ff = fieldFee || 0;
  S().payments.push({ id: uid(), studentId, date, lessonCount, unitFee, fieldFee: ff, amount: lessonCount * (unitFee - ff), createdAt: Date.now() });
  store.commit();
}
export function updatePayment(id, { date, lessonCount, fieldFee }) {
  const p = paymentById(id); if (!p) return;
  const ff = fieldFee || 0;
  p.date = date; p.lessonCount = lessonCount; p.fieldFee = ff; p.amount = lessonCount * (p.unitFee - ff);
  store.commit();
}
export function deletePayment(id) { S().payments = S().payments.filter((p) => p.id !== id); store.commit(); }

// ---- Konumlar ----
export function sortedLocations() {
  return [...S().savedLocations].sort((a, b) => b.usageCount - a.usageCount || b.lastUsedAt - a.lastUsedAt);
}
export function markLocationUsed(name) {
  name = (name || "").trim(); if (!name) return;
  let loc = S().savedLocations.find((l) => l.name === name);
  if (!loc) { loc = { id: uid(), name, lastUsedAt: Date.now(), usageCount: 0 }; S().savedLocations.push(loc); }
  loc.usageCount += 1; loc.lastUsedAt = Date.now();
}
export function addLocation(name) {
  name = (name || "").trim(); if (!name) return;
  if (S().savedLocations.some((l) => l.name === name)) return;
  S().savedLocations.push({ id: uid(), name, lastUsedAt: Date.now(), usageCount: 0 });
  store.commit();
}
// Konumu ekle ama YENİDEN ÇİZME (açık sheet kapanmasın) — sessizce kalıcılaştır.
// Swift LocationPickerView.commitNew() konumu form kaydedilmeden hemen ekler; bunun karşılığı.
export function addLocationQuiet(name) {
  name = (name || "").trim(); if (!name) return;
  if (S().savedLocations.some((l) => l.name === name)) return;
  S().savedLocations.push({ id: uid(), name, lastUsedAt: Date.now(), usageCount: 0 });
  store.flush().catch(() => {}); // kaydet, emit etme (render tetiklenmez)
}
export function renameLocation(id, name) { const l = S().savedLocations.find((x) => x.id === id); if (l) { l.name = name.trim(); store.commit(); } }
export function deleteLocation(id) { S().savedLocations = S().savedLocations.filter((l) => l.id !== id); store.commit(); }
export function setCoachName(name) { S().settings.coachName = name.trim() || "Coach Semih"; store.commit(); }
