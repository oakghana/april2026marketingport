export interface KowriMarketplaceOptions {
  clientName?: string
  reference?: string
  amount?: number | string
  marketplaceLink?: string
}

const sanitizePathValue = (value: string) =>
  value
    .trim()
    .replace(/[\/]+/g, '-')
    .replace(/\s+/g, ' ')

export function buildKowriMarketplaceLink(options: KowriMarketplaceOptions) {
  const clientName = sanitizePathValue(String(options.clientName || 'Client'))
  const reference = sanitizePathValue(String(options.reference || 'Invoice Payment'))
  const amountText = Number(options.amount || 0).toFixed(2)

  const rawLink = String(options.marketplaceLink || 'https://collections.kowri.app/6119').trim()
  const url = new URL(rawLink)
  const segments = url.pathname.split('/').filter(Boolean)
  const serviceCode = segments.reverse().find((segment) => /^\d+$/.test(segment)) || '6119'

  const encodedName = encodeURIComponent(clientName)
  const encodedReference = encodeURIComponent(reference)
  const encodedAmount = encodeURIComponent(amountText)

  url.pathname = `/main/${serviceCode}/${encodedName}/${encodedReference}/${encodedAmount}`
  url.searchParams.set('name', clientName)
  url.searchParams.set('reference', reference)
  url.searchParams.set('amount', amountText)
  url.hash = ''

  return url.toString()
}

export async function openKowriCheckout(options: KowriMarketplaceOptions) {
  const url = buildKowriMarketplaceLink(options)

  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return { url }
}
