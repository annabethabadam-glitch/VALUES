export function formatPrice(amountMinor: string, currency: string): string {
  const amount = BigInt(amountMinor);
  if (amount < 0n || amount > BigInt(Number.MAX_SAFE_INTEGER))
    throw new RangeError("Price out of display range");
  const formatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  });
  const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
  return formatter.format(Number(amount) / 10 ** digits);
}
