import type { FormEvent } from "react";

/** What to say under each field of the Ask sheet when it is empty. */
const MISSING: Record<string, string> = {
  question: "Write your question first.",
  organization: "Add your business name.",
  reply: "Add a phone number or an email, so we can reply.",
};
type Field = HTMLInputElement | HTMLTextAreaElement;
const noteOf = (field: Field) => field.closest(".kit-field")?.querySelector(".pg-missing");

/**
 * The browser would put its own bubble over the next field's label. This puts a red line under the empty one instead,
 * tied to it for a screen reader, and takes them to the first.
 */
function onInvalidCapture(e: FormEvent) {
  const field = e.target as Field;
  const said = MISSING[field.name];
  const label = field.closest(".kit-field");
  if (!said || !label) return;
  e.preventDefault();
  if (!noteOf(field)) {
    const note = document.createElement("span");
    note.className = "pg-missing";
    note.id = `pg-missing-${field.name}`;
    note.textContent = said;
    // The field keeps its own name, and the line is read after it.
    const name = label.querySelector("span");
    if (name) {
      name.id ||= `pg-field-${field.name}`;
      field.setAttribute("aria-labelledby", name.id);
    }
    label.append(note);
    field.setAttribute("aria-describedby", note.id);
    field.setAttribute("aria-invalid", "true");
  }
  if (field.form?.querySelector(":is(input, textarea):invalid") === field) {
    field.focus({ preventScroll: true });
    label.scrollIntoView({ block: "nearest" });
  }
}

/** Once there's something in it, the line goes. */
function onInputCapture(e: FormEvent) {
  const field = e.target as Field;
  if (!field.validity?.valid) return;
  noteOf(field)?.remove();
  field.removeAttribute("aria-describedby");
  field.removeAttribute("aria-invalid");
}

export const missing = { onInvalidCapture, onInputCapture };
