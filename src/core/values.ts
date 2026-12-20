export const isDecimal = (text: string) =>
  /^[+-]?(?:\d{1,20}(?:\.\d{0,10})?|\.\d{1,10})$/.test(text.trim());
export const validId = (s: string) =>
  /^[1-9]\d{16,19}$/.test(s.trim()) && BigInt(s.trim()) <= 18446744073709551615n;

export function validUrl(s: string) {
  if (!/^https?:\/\/[^\s<>\\]+$/i.test(s.trim())) return false;
  try {
    return !!new URL(s.trim()).hostname;
  } catch {
    return false;
  }
}

export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validSetting(kind: string, v: string) {
  if (!v) return true;
  switch (kind) {
    case "date":
      return validDate(v);
    case "number":
      return isDecimal(v);
    case "link":
      return validUrl(v);
    case "mention":
      return validId(v);
    case "toggle":
      return v === "yes";
    default:
      return true;
  }
}
