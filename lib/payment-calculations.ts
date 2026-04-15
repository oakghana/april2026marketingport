export const roundCurrency = (value: number | string | null | undefined): number => {
  const numericValue = Number(value) || 0
  return Number(numericValue.toFixed(2))
}

const getPositiveNumber = (...values: Array<number | string | null | undefined>) => {
  for (const value of values) {
    const numericValue = Number(value)
    if (Number.isFinite(numericValue) && numericValue > 0) {
      return numericValue
    }
  }
  return 0
}

export const getLineItemAmount = (item: any): number => {
  const explicitAmount = getPositiveNumber(item?.total_cost, item?.total, item?.amount, item?.line_total)
  if (explicitAmount > 0) {
    return roundCurrency(explicitAmount)
  }

  const quantity = Number(item?.quantity ?? item?.application_rate ?? 0) || 0
  const rate = Number(item?.rate ?? item?.rate_per_unit ?? item?.unit_rate ?? item?.unit_cost ?? item?.price ?? 0) || 0

  return roundCurrency(quantity * rate)
}

export function calculateInvoiceTotals(invoice?: any, fallbackLineItems?: any[]) {
  const lineItems = Array.isArray(invoice?.line_items) && invoice.line_items.length > 0
    ? invoice.line_items
    : Array.isArray(fallbackLineItems)
      ? fallbackLineItems
      : []

  const lineSubtotal = roundCurrency(
    lineItems.reduce((sum: number, item: any) => sum + getLineItemAmount(item), 0),
  )

  const storedSubtotal = roundCurrency(invoice?.subtotal)
  const baseSubtotal = lineSubtotal > 0 ? lineSubtotal : storedSubtotal

  const discountPercentage = Number(invoice?.discount_percentage) || 0
  const commissionPercentage = Number(invoice?.commission_percentage) || 0

  const discountAmount = roundCurrency(
    getPositiveNumber(invoice?.discount_amount) || (baseSubtotal > 0 ? (baseSubtotal * discountPercentage) / 100 : 0),
  )
  const commissionAmount = roundCurrency(
    getPositiveNumber(invoice?.commission_amount) || (baseSubtotal > 0 ? (baseSubtotal * commissionPercentage) / 100 : 0),
  )

  if (baseSubtotal <= 0) {
    const fallbackTotal = roundCurrency(invoice?.total_amount)
    return {
      lineItems,
      subtotal: fallbackTotal,
      discountPercentage,
      discountAmount: 0,
      commissionPercentage,
      commissionAmount: 0,
      taxExclusive: fallbackTotal,
      nhil: 0,
      getfund: 0,
      vat: 0,
      totalTax: 0,
      totalInclusive: fallbackTotal,
    }
  }

  const taxExclusive = roundCurrency(baseSubtotal - discountAmount + commissionAmount)
  const nhil = roundCurrency(taxExclusive * 0.025)
  const getfund = roundCurrency(taxExclusive * 0.025)
  const vat = roundCurrency(taxExclusive * 0.15)
  const totalTax = roundCurrency(nhil + getfund + vat)
  const totalInclusive = roundCurrency(taxExclusive + totalTax)

  return {
    lineItems,
    subtotal: baseSubtotal,
    discountPercentage,
    discountAmount,
    commissionPercentage,
    commissionAmount,
    taxExclusive,
    nhil,
    getfund,
    vat,
    totalTax,
    totalInclusive,
  }
}
