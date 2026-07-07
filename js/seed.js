// Hocam PWA — QA örnek verisi (native SeedData.swift ile BİREBİR).
// Yalnızca `?qa=1` ile ve boş veritabanında çalışır. Üretimde ASLA çalışmaz.
// Native ekran görüntüleriyle (docs/qa-screenshots) piksel karşılaştırması içindir.
import { store, uid } from "./store.js";

const DAY = 86400000;

function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }

/** QA modunda mı? (?qa=1) */
export function isQA() {
  try { return new URLSearchParams(location.search).get("qa") === "1"; }
  catch { return false; }
}

/** QA modunda HER yüklemede kanonik seed'e sıfırlar → deterministik piksel karşılaştırması.
 *  (Test sırasında yapılan değişiklikler kalıcı olmaz; her açılış native SeedData ile aynıdır.) */
export function seedQAIfNeeded() {
  if (!isQA()) return;
  store.state.students = [];
  store.state.lessons = [];
  store.state.payments = [];
  store.state.savedLocations = [];
  store.state.settings = { coachName: "Coach Semih" };
  store.state.flags = { didImportHistorical: true }; // QA'da Tan/Ali Parlak geçmiş import'u atlanır
  seed();
  store.commit();
}

function seed() {
  const S = store.state;
  const today = startOfDay(new Date());

  // Bir gün ofseti + saat → epoch ms
  const at = (dayOffset, hour, minute) => {
    const base = new Date(today.getTime() + dayOffset * DAY);
    base.setHours(hour, minute, 0, 0);
    return base.getTime();
  };

  // MARK: Konumlar
  const locNames = ["Halısaha Gol Park", "Yıldız Spor Tesisi", "Okul Sahası", "Kadıköy Halısaha"];
  locNames.forEach((name, i) => {
    S.savedLocations.push({
      id: uid(),
      name,
      lastUsedAt: today.getTime() - i * DAY,
      usageCount: (locNames.length - i) * 3, // 12, 9, 6, 3
    });
  });

  // MARK: Öğrenciler (createdAt artan → home sırası korunur)
  let seq = 0;
  const mkStudent = (name, fee, age, parents = []) => {
    const s = {
      id: uid(),
      name,
      age: age ?? null,
      fee,
      createdAt: today.getTime() + (seq++),
      parents: parents.map((p, i) => ({ id: uid(), name: p.name, phone: p.phone, createdAt: today.getTime() + i })),
    };
    S.students.push(s);
    return s;
  };

  const kerem = mkStudent("Kerem Aydın", 500, 14, [
    { name: "Ahmet Aydın", phone: "+90 532 111 22 33" },
    { name: "Elif Aydın", phone: "+90 532 999 88 77" },
  ]);
  const mert = mkStudent("Mert Yılmaz", 450, 12, [{ name: "Hasan Yılmaz", phone: "+90 533 222 33 44" }]);
  const ali = mkStudent("Ali Demir", 500, null, [{ name: "Veli Demir", phone: "+90 534 333 44 55" }]);
  const zeynep = mkStudent("Zeynep Kaya", 400, 10, [{ name: "Ayşe Kaya", phone: "+90 535 444 55 66" }]);
  const emir = mkStudent("Emir Şahin", 550, 13, [{ name: "Murat Şahin", phone: "+90 536 555 66 77" }]);

  const mkLesson = (dayOffset, start, end, loc, student, completed = false, canceled = false, note = null) => {
    S.lessons.push({
      id: uid(),
      studentId: student.id,
      startsAt: at(dayOffset, start[0], start[1]),
      endsAt: at(dayOffset, end[0], end[1]),
      location: loc,
      note,
      isCompleted: completed,
      isCanceled: canceled,
      canceledAt: null,
      createdAt: today.getTime() + (seq++),
    });
  };

  // Geçmişte `count` tamamlanmış ders (3 gün aralıkla), konum döngüsel.
  const fillCompleted = (count, student, startingDayOffset) => {
    for (let i = 0; i < count; i++) {
      const off = startingDayOffset - i * 3;
      mkLesson(off, [17, 0], [18, 0], locNames[i % locNames.length], student, true);
    }
  };

  // Kerem — 14 tamamlanan + bugün + 3 planlanan + 1 iptal
  fillCompleted(14, kerem, -6);
  mkLesson(0, [17, 0], [18, 0], "Halısaha Gol Park", kerem);        // bugün
  mkLesson(3, [18, 0], [19, 0], "Yıldız Spor Tesisi", kerem);       // planlanan
  mkLesson(6, [18, 30], [19, 30], "Halısaha Gol Park", kerem);      // planlanan
  mkLesson(9, [17, 0], [18, 0], "Kadıköy Halısaha", kerem);         // planlanan
  mkLesson(-2, [18, 0], [19, 0], "Yıldız Spor Tesisi", kerem, false, true); // iptal (canceledAt=null → grace dışı, gizli)

  fillCompleted(9, mert, -5);
  mkLesson(1, [16, 0], [17, 0], "Okul Sahası", mert);

  fillCompleted(20, ali, -4);
  mkLesson(2, [17, 0], [18, 0], "Halısaha Gol Park", ali);

  fillCompleted(6, zeynep, -7);
  mkLesson(0, [18, 30], [19, 30], "Yıldız Spor Tesisi", zeynep);    // bugün

  fillCompleted(11, emir, -3);
  mkLesson(4, [17, 30], [18, 30], "Okul Sahası", emir);             // planlanan

  // MARK: Ödemeler (paketler) — Kerem 6+4+4 = 14 ders, ₺7.000
  const mkPayment = (dayOffset, count, unitFee, student) => {
    S.payments.push({
      id: uid(),
      studentId: student.id,
      date: today.getTime() + dayOffset * DAY,
      lessonCount: count,
      unitFee,
      fieldFee: 0,
      amount: count * unitFee,
      createdAt: today.getTime() + (seq++),
    });
  };
  mkPayment(-7, 6, kerem.fee, kerem);
  mkPayment(-21, 4, kerem.fee, kerem);
  mkPayment(-35, 4, kerem.fee, kerem);
  mkPayment(-10, 8, ali.fee, ali);
  mkPayment(-14, 4, mert.fee, mert);
}
