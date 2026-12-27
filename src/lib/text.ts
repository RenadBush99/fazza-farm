/** Rules and wording shared by the browser forms and the server. */
export const LIMITS = { nameMin: 2, nameMax: 40, messageMin: 2, messageMax: 280, passwordMin: 8 };

export const USERNAME = /^[a-z0-9](?:[a-z0-9-]{1,22})[a-z0-9]$/;

/** Removes invisible and direction-forcing characters and tames whitespace. */
export function cleanLine(value: string): string {
  return cleanText(value).replace(/\s+/g, " ").trim();
}

export function cleanText(value: string): string {
  return value
    .normalize("NFC")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, "")
    .replace(/(\p{M}{4})\p{M}+/gu, "$1")
    .replace(/[^\S\n]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const containsLink = (value: string) =>
  /(https?:|www\.|\b[a-z0-9-]+\.(com|net|org|sa|io|me|co|info|shop|store|link|xyz|site|app|ly)\b)/i.test(value);

const digits = new Intl.NumberFormat("ar-SA", { useGrouping: false, numberingSystem: "arab" });
export const arabicNumber = (n: number) => digits.format(n);

/** Arabic counts change the noun: شجرة، شجرتان، ٣ أشجار، ١١ شجرة. */
export function treesPhrase(n: number): string {
  if (n === 0) return "لا أشجار بعد";
  if (n === 1) return "شجرة واحدة";
  if (n === 2) return "شجرتان";
  const r = n % 100;
  return `${arabicNumber(n)} ${r >= 3 && r <= 10 ? "أشجار" : "شجرة"}`;
}

export function agePhrase(iso: string, now = Date.now()): string {
  const d = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  if (d <= 0) return "زُرعت اليوم";
  if (d === 1) return "تنمو منذ أمس";
  if (d === 2) return "تنمو منذ يومين";
  if (d <= 10) return `تنمو منذ ${arabicNumber(d)} أيام`;
  if (d < 60) return `تنمو منذ ${arabicNumber(d)} يومًا`;
  const m = Math.floor(d / 30);
  if (m === 2) return "تنمو منذ شهرين";
  if (m <= 10) return `تنمو منذ ${arabicNumber(m)} أشهر`;
  if (m < 24) return "تنمو منذ عام";
  const y = Math.floor(d / 365);
  return y <= 2 ? "تنمو منذ عامين" : `تنمو منذ ${arabicNumber(y)} أعوام`;
}

export const gregorian = (iso: string) =>
  new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
export const hijri = (iso: string) =>
  new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura-nu-arab", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
