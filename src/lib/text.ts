export function readText(
  value: FormDataEntryValue | null,
  max: number,
): { ok: true; text: string } | { ok: false; error: string } {
  if (typeof value !== "string") return { ok: true, text: "" };
  const text = value.trim();
  if (text.length > max) return { ok: false, error: `Keep that under ${max} characters.` };
  return { ok: true, text };
}

export function readRequired(
  value: FormDataEntryValue | null,
  max: number,
  label: string,
): { ok: true; text: string } | { ok: false; error: string } {
  const read = readText(value, max);
  if (!read.ok) return read;
  if (!read.text) return { ok: false, error: `${label} is required.` };
  return read;
}
