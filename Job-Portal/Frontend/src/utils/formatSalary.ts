// Formats salary bounds as Indian-grouped rupee amounts without a pay period.
function formatRupees(amount: number): string {
  return `₹${new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(amount)}`
}

export function formatSalary(
  min: number | null | undefined,
  max: number | null | undefined,
): string {
  if (min != null && max != null) {
    return `${formatRupees(min)} – ${formatRupees(max)}`
  }

  if (min != null) {
    return `From ${formatRupees(min)}`
  }

  if (max != null) {
    return `Up to ${formatRupees(max)}`
  }

  return 'Not disclosed'
}
