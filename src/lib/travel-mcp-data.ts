import { changesCheckedOn, changesFor } from '../data/benefit-changes'
import { cardReviews } from '../data/card-reviews'
import { cardSlugPath, travelPath } from '../i18n/routes'
import { ui } from '../i18n/ui'
import type { CmsCardBenefit, CmsCreditCard } from './cms'

// Bind issuer citations to the issuing bank, never an image credit or another bank's page.
const issuers: Record<string, string> = {
  美國運通: 'americanexpress.com', 國泰世華: 'cathaybk.com.tw', 中國信託: 'ctbcbank.com',
  星展銀行: 'dbs.com.tw', 玉山銀行: 'esunbank.com', 台北富邦: 'fubon.com',
  匯豐銀行: 'hsbc.com.tw', 渣打銀行: 'sc.com', 永豐銀行: 'sinopac.com',
  台新銀行: 'taishinbank.com.tw', 聯邦銀行: 'ubot.com.tw', 元大銀行: 'yuantabank.com.tw',
}

function publisher(url: string) {
  const { protocol, hostname, username, password } = new URL(url)
  if (protocol === 'https:' && !username && !password) {
    if (hostname === 'www.thsrc.com.tw') return '台灣高鐵'
    const match = Object.entries(issuers).find(([, domain]) => hostname === domain || hostname.endsWith('.' + domain))
    if (match) return match[0]
  }
  throw new Error('Unrecognized TRAVEL reference: ' + hostname)
}

function bankSources(card: CmsCreditCard) {
  const sources = [...(card.sources ?? [])]
  // Payload can store just the main link. Retain the reviewed supplementary
  // terms only while that product URL still matches.
  const reviewed = cardReviews[card.slug]?.sources
  if (!sources.length && reviewed && reviewed[0].url === card.officialUrl) sources.push(...reviewed)
  if (card.officialUrl && !sources.some(s => s.url === card.officialUrl)) {
    sources.unshift({ label: card.name, url: card.officialUrl })
  }
  if (!sources.length || sources.some(s => publisher(s.url) !== card.bank)) {
    throw new Error('Missing or mismatched TRAVEL issuer source for ' + card.slug)
  }
  return sources.map(({ label, url }) => ({ label, url }))
}

const labels = ui('zh').travel.benefitTypes

// Explicit public projection. No CMS IDs, nested records, uploads or editor metadata.
function benefit(b: CmsCardBenefit) {
  return {
    type: b.benefitType, label: labels[b.benefitType], title: b.title,
    description: b.description || undefined, conditions: b.conditions || undefined,
    guestPolicy: b.guestPolicy || undefined,
    supplementaryCardEligible: b.supplementaryCardEligible ?? undefined,
    requirePhysicalCard: b.requirePhysicalCard ?? undefined,
    insuranceTravel: b.insuranceTravel ?? undefined, insuranceOverseas: b.insuranceOverseas ?? undefined,
    insuranceFlightDelay: b.insuranceFlightDelay ?? undefined, insuranceBaggageDelay: b.insuranceBaggageDelay ?? undefined,
    insuranceBaggageLost: b.insuranceBaggageLost ?? undefined, insuranceTripCancel: b.insuranceTripCancel ?? undefined,
    airline: b.airline && typeof b.airline === 'object' ? b.airline.name : undefined,
    lounge: b.lounge && typeof b.lounge === 'object' ? b.lounge.name : undefined,
    programs: b.program?.flatMap(p => p && typeof p === 'object' ? [p.name] : []),
  }
}

export function travelMcpData(cards: CmsCreditCard[]) {
  const baseUrl = 'https://milifix.com'
  return {
    url: baseUrl + travelPath('zh') + '/',
    changesCheckedOn: changesCheckedOn.replaceAll('/', '-'),
    cards: cards.map(card => ({
      slug: card.slug, name: card.name, bank: card.bank, network: card.cardNetwork,
      url: baseUrl + cardSlugPath('zh', card.slug) + '/',
      annualFee: card.annualFee, annualFeeNote: card.annualFeeNote,
      annualFeeWaivable: card.annualFeeWaivable ?? 'unknown',
      supplementaryCardFee: card.supplementaryCardFee, supplementaryCardMax: card.supplementaryCardMax,
      signUpBonus: card.signUpBonus || undefined, renewalBonus: card.renewalBonus || undefined,
      description: card.description, lastVerifiedAt: card.lastVerifiedAt,
      sources: bankSources(card),
      benefits: card.benefits.map(benefit),
      changes2027: changesFor(card.slug).map(({ title, summary, period, before, after, note, references }) => ({
        title, summary, period, before, after, note,
        references: references.map(({ label, url }) => ({ publisher: publisher(url), label, url })),
      })),
    })),
  }
}
