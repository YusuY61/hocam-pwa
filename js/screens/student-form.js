// Hocam PWA — Yeni Öğrenci / Öğrenciyi Düzenle sheet'i (SPEC §5.8).
// null = yeni öğrenci; dolu = düzenleme. Veliler opsiyonel ve birden fazla olabilir.
import { el, clear, icon } from "../ui.js";
import { sheet } from "../app.js";
import { sheetHeader, sheetSectionHeader, fieldGroup, fieldRow, fieldCaption, rowDivider } from "../components.js";
import { addStudent, updateStudent, sortedParents } from "../models.js";

// Sağ hizalı metin alanı (field-row trailing) — daktilo sırasında draw YOK.
// inputmode "numeric" ise yalnızca rakam kabul edilir (Swift .numberPad; ör. Yaş).
function textField({ value, placeholder, inputmode, oninput }) {
  const input = el("input", {
    type: "text",
    value: value || "",
    placeholder,
    inputmode: inputmode || null,
    style: "text-align:right;font-size:17px;color:var(--text);width:100%;caret-color:var(--green);background:none",
  });
  input.addEventListener("input", (e) => {
    if (inputmode === "numeric") { const v = e.target.value.replace(/\D/g, ""); if (v !== e.target.value) e.target.value = v; }
    if (oninput) oninput(e);
  });
  return input;
}

export function presentStudentForm(student = null) {
  const model = {
    name: student ? student.name : "",
    age: student && student.age != null ? String(student.age) : "",
    fee: student ? String(student.fee) : "",
    parents: student
      ? sortedParents(student).map((p) => ({ name: p.name, phone: p.phone }))
      : [],
  };

  const saveEnabled = () => model.name.trim() !== "" && parseFloat(model.fee) > 0;

  sheet.present(() => {
    const root = el("div", { class: "sheet-content" });
    const grabber = el("div", { class: "sheet-grabber" });
    const body = el("div", { class: "sheet-body", dataset: { scroll: "student-form" } });

    function onSave() {
      if (!saveEnabled()) return; // pasifken tıklama yok sayılır
      const age = model.age.trim() ? parseInt(model.age.trim(), 10) : null;
      const fee = parseFloat(model.fee);
      const parents = model.parents.filter((p) => p.name.trim() || p.phone.trim());
      if (student) updateStudent(student.id, { name: model.name, age, fee, parents });
      else addStudent({ name: model.name, age, fee, parents });
      sheet.dismiss();
    }

    // Kaydet her zaman bağlı (tek dinleyici); aktiflik onSave içinde korunur.
    const header = () =>
      sheetHeader({
        title: student ? "Öğrenciyi Düzenle" : "Yeni Öğrenci",
        saveEnabled: true,
        onCancel: () => sheet.dismiss(),
        onSave,
      });

    // Kaydet'in yalnızca GÖRÜNÜMÜNÜ (aktif/pasif) daktilo sırasında güncelle → focus korunur.
    function refreshSave() {
      const btn = root.querySelector(".sh-save");
      if (btn) btn.classList.toggle("disabled", !saveEnabled());
    }

    function draw() {
      clear(root);
      clear(body);

      // 1) ÖĞRENCİ (başlıksız ilk grup): Ad Soyad + Yaş
      body.append(
        fieldGroup([
          fieldRow("Ad Soyad", textField({
            value: model.name, placeholder: "Kerem Aydın",
            oninput: (e) => { model.name = e.target.value; refreshSave(); },
          })),
          rowDivider(15),
          fieldRow("Yaş", textField({
            value: model.age, placeholder: "14", inputmode: "numeric",
            oninput: (e) => (model.age = e.target.value),
          })),
        ]),
      );

      // 2) VELİLER (opsiyonel, çoklu)
      body.append(sheetSectionHeader("Veliler"));
      model.parents.forEach((draft, idx) => {
        body.append(
          el("div", { class: "field-group" }, [
            fieldRow("Ad Soyad", textField({
              value: draft.name, placeholder: "Veli adı",
              oninput: (e) => (draft.name = e.target.value),
            })),
            rowDivider(15),
            fieldRow("Telefon", textField({
              value: draft.phone, placeholder: "Telefon", inputmode: "tel",
              oninput: (e) => (draft.phone = e.target.value),
            })),
            rowDivider(15),
            el("button", {
              class: "parent-remove",
              onClick: () => { model.parents.splice(idx, 1); draw(); },
            }, [icon("trash", { size: 14, weight: 2, color: "var(--red)" }), el("span", {}, "Veliyi Kaldır")]),
          ]),
        );
      });
      body.append(
        el("button", {
          class: "parent-add",
          onClick: () => { model.parents.push({ name: "", phone: "" }); draw(); },
        }, [icon("plus", { size: 16, weight: 2.4, color: "var(--green)" }), el("span", {}, "Veli Ekle")]),
        fieldCaption("İsteğe bağlı. Birden fazla veli ekleyebilirsin."),
      );

      // 3) ÜCRET
      body.append(
        sheetSectionHeader("Ücret"),
        (() => {
          const cur = el("span", { class: `cur${model.fee ? " on" : ""}` }, "₺");
          return fieldGroup([
            fieldRow("Ders ücreti",
              el("div", { class: "fee-input" }, [
                cur,
                el("input", {
                  type: "text", value: model.fee, placeholder: "500", inputmode: "numeric",
                  oninput: (e) => {
                    const v = e.target.value.replace(/\D/g, ""); // yalnızca rakam (Swift .numberPad)
                    if (v !== e.target.value) e.target.value = v;
                    model.fee = v;
                    cur.classList.toggle("on", !!model.fee); // ₺ rengini canlı güncelle
                    refreshSave();
                  },
                }),
              ]),
            ),
          ]);
        })(),
        fieldCaption("Her ders bu ücret üzerinden hesaplanır. Ödemeler bölümünde kullanılır."),
      );

      root.append(grabber, header(), body);
      refreshSave(); // başlangıç görünümü (yeni öğrenci → pasif)
    }

    draw();
    return root;
  });
}
