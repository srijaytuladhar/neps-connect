/** "NPR 50,000 – 80,000" with Nepali digit grouping, or null when no salary is given. */
export function formatSalary(min: number | null, max: number | null, locale: string) {
  const number = new Intl.NumberFormat(`${locale}-IN`, { maximumFractionDigits: 0 });
  const amounts = [...new Set([min, max].filter((v) => v !== null))].map((v) => number.format(v));
  return amounts.length ? `NPR ${amounts.join(" – ")}` : null;
}
