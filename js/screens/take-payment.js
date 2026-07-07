// Hocam PWA — Ödeme Al / Düzenle (PAKET satışı sheet'i).
// KURAL: Ödeme belirli derslere bağlanmaz; "X derslik paket" satılır.
// Opsiyonel saha ücreti (ders başı gider) tahsilattan düşülür → NET tahsilat.
import { el, clear } from "../ui.js";
import { sheet } from "../app.js";
import { sheetHeader, sheetSectionHeader, fieldGroup, fieldRow, fieldCaption, rowDivider, stepper, pickerChip } from "../components.js";
import { presentDatePicker } from "./pickers.js";
import { money, Fmt, Cal } from "../format.js";
import { addPayment, updatePayment } from "../models.js";

// Tarih çipi metni ("5 Tem 2026") — Fmt.short + yıl.
function chipLabel(d) { return `${Fmt.short(d)} ${d.getFullYear()}`; }

export function presentTakePayment(student, payment = null) {
  const existingField = payment ? payment.fieldFee : 0;
  const model = {
    date: payment ? new Date(payment.date) : new Date(),
    count: payment ? payment.lessonCount : 4,
    fieldFeeEnabled: existingField > 0,
    fieldFeeText: existingField > 0 ? String(existingField) : "",
  };

  // Düzenlemede ödemenin kendi unitFee snapshot'ı korunur; yeni ödemede güncel fee.
  const effectiveFee = payment ? payment.unitFee : student.fee;
  const fieldFeeValue = () => (model.fieldFeeEnabled ? (parseFloat(model.fieldFeeText) || 0) : 0);

  sheet.present(() => {
    const root = el("div", { class: "sheet-content" });

    // --- Alt sabit bar (pay-foot): stepper/toggle → draw() ile yeniden kurulur,
    //     saha ücreti metni → sadece bu bar canlı güncellenir (draw yok). ---
    const payFoot = el("div", { class: "pay-foot" });
    function fillPayFoot() {
      clear(payFoot);
      const ff = fieldFeeValue();
      const gross = effectiveFee * model.count;
      const fTotal = ff * model.count;
      const net = gross - fTotal;
      const showsBreakdown = model.fieldFeeEnabled && ff > 0;
      if (showsBreakdown) {
        payFoot.append(
          el("div", { class: "pf-break" }, [
            el("span", { class: "lbl" }, `Brüt · ${model.count} × ${money(effectiveFee)}`),
            el("span", { class: "val" }, money(gross)),
          ]),
          el("div", { class: "pf-break" }, [
            el("span", { class: "lbl" }, `Saha gideri · ${model.count} × ${money(ff)}`),
            el("span", { class: "val", style: "color:var(--orange)" }, "−" + money(fTotal)),
          ]),
          el("div", { class: "pf-hair" }),
        );
      }
      payFoot.append(
        el("div", { class: "pf-net" }, [
          el("span", { class: "lbl" }, showsBreakdown ? "Net tahsilat" : `${model.count} ders için ödeme`),
          el("span", { class: "amt" }, money(net)),
        ]),
      );
    }

    function onSave() {
      const fee = fieldFeeValue();
      if (payment) updatePayment(payment.id, { date: model.date.getTime(), lessonCount: model.count, fieldFee: fee });
      else addPayment({ studentId: student.id, date: model.date.getTime(), lessonCount: model.count, unitFee: student.fee, fieldFee: fee });
      sheet.dismiss();
    }

    const grabber = el("div", { class: "sheet-grabber" });
    const header = sheetHeader({
      title: payment ? "Ödemeyi Düzenle" : "Ödeme Al",
      saveEnabled: true,
      onCancel: () => sheet.dismiss(),
      onSave,
    });

    const body = el("div", { class: "sheet-body", dataset: { scroll: "take-payment" } });

    function draw() {
      clear(body);

      // 1) Ödeme tarihi
      const chip = pickerChip(chipLabel(model.date), () => presentDatePicker(model.date, (picked) => {
        model.date = picked;
        draw(); // "· Bugün" ve etiket güncellensin
      }));
      const dateTrailing = el("div", { style: "display:flex;align-items:center;gap:6px" }, [chip]);
      if (Cal.isSameDay(model.date, new Date())) dateTrailing.append(el("span", { class: "date-today" }, "· Bugün"));
      body.append(fieldGroup([fieldRow("Ödeme tarihi", dateTrailing)]));

      // 2) Paket
      body.append(el("div", { style: "display:flex;flex-direction:column;gap:8px" }, [
        sheetSectionHeader("Paket"),
        fieldGroup([
          fieldRow("Ders sayısı", stepper(model.count, (v) => { model.count = v; fillPayFoot(); draw(); }, 1, 99)),
          rowDivider(15),
          fieldRow("Ders ücreti", el("span", { style: "font-size:17px;color:var(--text)" }, money(effectiveFee))),
        ]),
      ]));

      // 3) Saha Ücreti (Gider)
      const feeRows = [
        fieldRow("Saha ücreti var", toggle(model.fieldFeeEnabled, (on) => { model.fieldFeeEnabled = on; fillPayFoot(); draw(); })),
      ];
      if (model.fieldFeeEnabled) {
        const cur = el("span", { class: "cur" + (model.fieldFeeText ? " on" : "") }, "₺");
        const feeInput = el("input", {
          type: "text", inputmode: "numeric", value: model.fieldFeeText, placeholder: "0",
          onInput: (e) => {
            const v = e.target.value.replace(/\D/g, ""); // yalnızca rakam (Swift .numberPad)
            if (v !== e.target.value) e.target.value = v;
            model.fieldFeeText = v;
            cur.className = "cur" + (model.fieldFeeText ? " on" : "");
            fillPayFoot(); // sadece alt barı güncelle — draw yok (odak korunur).
          },
        });
        feeRows.push(rowDivider(15), fieldRow("Saha ücreti (ders başı)", el("span", { class: "fee-input" }, [cur, feeInput])));
      }
      body.append(el("div", { style: "display:flex;flex-direction:column;gap:8px" }, [
        sheetSectionHeader("Saha Ücreti (Gider)"),
        fieldGroup(feeRows),
        fieldCaption("Her ders için ödediğin saha kirası. Tahsilattan (ders sayısı × saha ücreti) düşülür."),
      ]));

      fillPayFoot();
    }

    draw();
    root.append(grabber, header, body, payFoot);
    return root;
  });
}

// iOS toggle
function toggle(on, cb) {
  return el("label", { class: "switch" }, [
    el("input", { type: "checkbox", checked: on, onChange: (e) => cb(e.target.checked) }),
    el("span", { class: "track" }),
    el("span", { class: "knob" }),
  ]);
}
