/** Amount in words with Pakistani grouping (thousand, lakh, crore): 1250000 → "Twelve Lakh Fifty Thousand". */
const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

const two = (n: number) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : ""));
function three(n: number) {
  let s = "";
  if (n >= 100) { s = ONES[Math.floor(n / 100)] + " Hundred"; n %= 100; if (n) s += " "; }
  return s + (n ? two(n) : "");
}

export function amountInWords(value: number): string {
  let n = Math.floor(Math.abs(Number(value) || 0));
  if (n === 0) return "Zero";
  const parts: string[] = [];
  for (const [unit, name] of [[10_000_000, "Crore"], [100_000, "Lakh"], [1000, "Thousand"]] as const) {
    if (n >= unit) {
      const q = Math.floor(n / unit);
      parts.push((q >= 100 ? three(q) : two(q)) + " " + name);
      n %= unit;
    }
  }
  if (n) parts.push(three(n));
  return parts.join(" ");
}
