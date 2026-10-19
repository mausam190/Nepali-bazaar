const rupeeFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export function formatNpr(amount: number): string {
  return `Rs. ${rupeeFormatter.format(amount)}`;
}
