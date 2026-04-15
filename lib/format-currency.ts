/**
 * Format a number as currency with commas
 * @param amount - The number to format
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted string with commas (e.g., "1,234.56")
 */
export function formatAmount(amount: number | string | null | undefined, decimals: number = 2): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  
  if (num === null || num === undefined || isNaN(num)) {
    return '0.00'
  }
  
  return num.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })
}

/**
 * Format a number as GHS currency with commas
 * @param amount - The number to format
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted string with GHS prefix (e.g., "GHS 1,234.56")
 */
export function formatCurrency(amount: number | string | null | undefined, decimals: number = 2): string {
  return `GHS ${formatAmount(amount, decimals)}`
}

/**
 * Format a number as GH₵ currency with commas
 * @param amount - The number to format
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted string with GH₵ prefix (e.g., "GH₵ 1,234.56")
 */
export function formatCediSymbol(amount: number | string | null | undefined, decimals: number = 2): string {
  return `GH₵ ${formatAmount(amount, decimals)}`
}
