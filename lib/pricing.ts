export function calculate(
  subtotal: number,
  percent: number,
  shipping: "standard" | "express",
) {
  const discount = Math.round((subtotal * percent) / 100);
  const freight =
    shipping === "express" ? 24900 : subtotal >= 299900 ? 0 : 9900;
  const tax = Math.round((subtotal - discount) * 0.05);
  return {
    subtotal,
    discount,
    freight,
    tax,
    total: subtotal - discount + freight + tax,
  };
}
export const money = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: n % 100 ? 2 : 0,
    minimumFractionDigits: n % 100 ? 2 : 0,
  }).format(n / 100);
export const day = (d: string | Date) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
