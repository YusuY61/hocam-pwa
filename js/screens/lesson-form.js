// Hocam PWA — Ders Ekle / Düzenle sheet'i (LessonFormView + LocationPickerView).
// Tarih + Başlangıç/Bitiş saatleri, konum seçici ve isteğe bağlı not.
import { el, icon, clear } from "../ui.js";
import { sheet } from "../app.js";
import { sheetHeader, fieldGroup, fieldRow, rowDivider, sheetSectionHeader, pickerChip } from "../components.js";
import { Fmt } from "../format.js";
import { sortedLocations, addLesson, updateLesson, addLocationQuiet } from "../models.js";
import { presentDatePicker, presentTimePicker } from "./pickers.js";

export function presentLessonForm(student, lesson = null) {
  const isEditing = lesson != null;

  // Yerel model (Date nesneleri). Yeni: bugün + 17:00/18:00.
  let model;
  if (isEditing) {
    model = {
      date: new Date(lesson.startsAt),
      start: new Date(lesson.startsAt),
      end: new Date(lesson.endsAt),
      location: lesson.location || "",
      note: lesson.note || "",
    };
  } else {
    const today = new Date();
    const s = new Date(today); s.setHours(17, 0, 0, 0);
    const e = new Date(today); e.setHours(18, 0, 0, 0);
    model = { date: today, start: s, end: e, location: "", note: "" };
  }

  // Satır-içi "yeni konum" durumu (yazılan metin draw() boyunca korunur).
  model.addingNew = false;
  model.newName = "";

  const saveEnabled = () => model.location.trim().length > 0;

  sheet.present(() => {
    const root = el("div", { class: "sheet-content" });
    const grabber = el("div", { class: "sheet-grabber" });

    function draw() {
      clear(root);
      root.append(
        grabber,
        sheetHeader({
          title: isEditing ? "Dersi Düzenle" : "Ders Ekle",
          saveEnabled: saveEnabled(),
          onCancel: () => sheet.dismiss(),
          onSave,
        }),
        buildBody()
      );
    }

    // ---- Gövde ----
    function buildBody() {
      // Not alanı: keystroke'ta draw() YOK (focus kaybı) → değeri kaydederken DOM'dan oku.
      const noteField = el("textarea", {
        class: "note-field",
        placeholder: "Ör. Şut ve pas çalışması...",
      });
      noteField.value = model.note;
      // 3→6 satır otomatik büyüme (Swift lineLimit(3...6)); max-height'a gelince kaydırır.
      const autoGrow = () => { noteField.style.height = "auto"; noteField.style.height = Math.max(92, noteField.scrollHeight) + "px"; };
      noteField.addEventListener("input", (e) => { model.note = e.target.value; autoGrow(); });
      requestAnimationFrame(autoGrow);

      return el("div", { class: "sheet-body", dataset: { scroll: "lesson-form" } }, [
        timeGroup(),
        sheetSectionHeader("Konum"),
        locationPicker(),
        sheetSectionHeader("Not (İsteğe Bağlı)"),
        noteField,
      ]);
    }

    // 1) Tarih / Başlangıç / Bitiş
    function timeGroup() {
      return fieldGroup([
        fieldRow("Tarih", dateChip()),
        rowDivider(15),
        fieldRow("Başlangıç", timeChip("start")),
        rowDivider(15),
        fieldRow("Bitiş", timeChip("end")),
      ]);
    }

    // Çip etiketi yerinde güncellenir (draw YOK → seçici sarsılmaz).
    function dateChip() {
      const dateLabel = () => Fmt.short(model.date) + " " + model.date.getFullYear(); // "5 Tem 2026"
      const chip = pickerChip(dateLabel(), () => presentDatePicker(model.date, (picked) => {
        // Seçilen gün + mevcut saat korunur (model.date yalnız Y/M/D taşır).
        model.date = new Date(picked.getFullYear(), picked.getMonth(), picked.getDate(),
          model.date.getHours(), model.date.getMinutes(), 0, 0);
        chip.querySelector(".dc-text").textContent = dateLabel();
      }));
      return chip;
    }

    function timeChip(key) {
      const label = () => Fmt.time(model[key]);
      const chip = pickerChip(label(), () => presentTimePicker(model[key], key === "start" ? "Başlangıç" : "Bitiş", (h, m) => {
        model[key].setHours(h, m, 0, 0);
        chip.querySelector(".dc-text").textContent = label();
      }));
      return chip;
    }

    // 2) Konum seçici
    function locationPicker() {
      const names = sortedLocations().map((l) => l.name);

      const rows = names.map((name) => {
        const selected = name === model.location;
        return el("button", {
          class: `loc-option${selected ? " sel" : ""}`,
          onClick: () => { model.location = name; draw(); },
        }, [
          el("span", {}, name),
          selected ? icon("check", { size: 16, weight: 2.4, color: "var(--green)" }) : null,
        ]);
      });

      if (model.addingNew) {
        rows.push(newLocationField());
      } else {
        rows.push(el("button", {
          class: "loc-add",
          onClick: () => { model.addingNew = true; draw(); },
        }, [icon("plus", { size: 16, weight: 2.4, color: "var(--green)" }), "Yeni konum ekle"]));
      }

      return el("div", { class: "loc-list" }, rows);
    }

    function newLocationField() {
      // Yazılan metin model.newName'de tutulur → draw() (tarih/saat/konum değişimi) onu SİLMEZ.
      const input = el("input", {
        type: "text",
        placeholder: "Konum adı",
        value: model.newName,
        style: "flex:1;min-width:0;font-size:17px;color:var(--text);background:none;caret-color:var(--green)",
      });
      // "Ekle": boşken pasif (text3, tıklama no-op — Swift .disabled), doluyken green.
      const add = el("button", {
        style: "flex:none;font-size:15px;font-weight:600;color:var(--text3)",
      }, "Ekle");
      const refresh = () => { add.style.color = model.newName.trim() ? "var(--green)" : "var(--text3)"; };
      // Ekle butonu: yalnızca dolu ise ekle (boşta no-op → alan açık kalır, Swift ile birebir).
      const commitFromButton = () => { if (model.newName.trim()) commit(); };
      // Enter/Done: boşsa alanı kapat, doluysa ekle (Swift onSubmit → commitNew).
      const commit = () => {
        const trimmed = model.newName.trim();
        model.addingNew = false;
        if (trimmed) { addLocationQuiet(trimmed); model.location = trimmed; }
        model.newName = "";
        draw();
      };
      add.addEventListener("click", commitFromButton);
      input.addEventListener("input", (e) => { model.newName = e.target.value; refresh(); });
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } });
      const row = el("div", { class: "loc-option", style: "gap:12px" }, [input, add]);
      requestAnimationFrame(() => { input.focus(); const n = input.value.length; try { input.setSelectionRange(n, n); } catch {} });
      return row;
    }

    // ---- Kaydet ----
    function onSave() {
      const trimmed = model.location.trim();
      if (!trimmed) return;
      const startsAt = combine(model.date, model.start);
      const endsAt = combine(model.date, model.end);
      const note = model.note.trim();
      if (isEditing) {
        updateLesson(lesson.id, { startsAt, endsAt, location: trimmed, note });
      } else {
        addLesson({ studentId: student.id, startsAt, endsAt, location: trimmed, note });
      }
      sheet.dismiss();
    }

    draw();
    return root;
  });
}

// ---- Yardımcılar ----
// Seçilen tarih (Y/M/D) ile seçilen saati (H:M) birleştir → epoch-ms.
function combine(day, time) {
  const d = new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.getHours(), time.getMinutes(), 0, 0);
  return d.getTime();
}
