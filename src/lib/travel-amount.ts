export function formatInsuranceAmount(amount: number, lang: string) {
  const unit = lang === 'en' ? 1_000_000 : 10_000
  const label = lang === 'en' ? 'M' : lang === 'ja' ? '万' : '萬'
  if (amount < unit || amount % unit !== 0) return `NT$ ${amount.toLocaleString('en-US')}`
  return `NT$ ${(amount / unit).toLocaleString('en-US')} ${label}`
}
