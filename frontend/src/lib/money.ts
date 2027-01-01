/**
 * Integer paise <-> rupee display helpers.
 * Hard Rule #7: All money is stored as integers in paise (₹1 = 100 paise).
 */

export function formatPaise(paise: number): string {
  if (!Number.isInteger(paise) || paise < 0) {
    throw new Error("Money value must be a non-negative integer in paise.");
  }

  const rupees = Math.floor(paise / 100);
  const remainderPaise = paise % 100;
  const formattedRupees = rupees.toLocaleString("en-IN");

  if (remainderPaise === 0) {
    return `₹${formattedRupees}`;
  }

  return `₹${formattedRupees}.${String(remainderPaise).padStart(2, "0")}`;
}

export function rupeesToPaise(rupees: number): number {
  if (rupees < 0 || !Number.isFinite(rupees)) {
    throw new Error("Rupee value must be a non-negative number.");
  }
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  if (!Number.isInteger(paise) || paise < 0) {
    throw new Error("Money value must be a non-negative integer in paise.");
  }
  return paise / 100;
}
