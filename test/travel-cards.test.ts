import { describe, it, expect, afterEach, vi } from 'vitest'
import { cardReviews } from '../src/data/card-reviews'
import { getCardsByAirline, getCreditCard, getCreditCards, type CmsCreditCard } from '../src/lib/cms'
import { reviewCards } from '../src/lib/travel-cards'
import { formatInsuranceAmount } from '../src/lib/travel-amount'

const oldCard = (slug: string): CmsCreditCard => ({
  id: slug, slug, name: slug, bank: '測試銀行', cardNetwork: 'visa', annualFee: 999,
  tags: [{ id: '1', tag: '舊標籤' }], signUpBonus: '舊活動', supplementaryCardMax: 9,
  benefits: [{ id: 'old', benefitType: 'miles', airline: 'wrong', title: '過期優惠' }],
})

describe('travel card reviews', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('keeps an official reference and a dated decision for each of the 48 listings', () => {
    const entries = Object.values(cardReviews)
    expect(entries).toHaveLength(48)
    expect(entries.filter((r) => r.status === 'active')).toHaveLength(45)
    const bankDomain = /(^|\.)(americanexpress\.com|cathaybk\.com\.tw|ctbcbank\.com|dbs\.com\.tw|esunbank\.com|fubon\.com|hsbc\.com\.tw|sc\.com|sinopac\.com|taishinbank\.com\.tw|ubot\.com\.tw|yuantabank\.com\.tw)$/
    for (const entry of entries) {
      expect(Date.parse(entry.verifiedAt)).toBeGreaterThan(0)
      expect(entry.sources.length).toBeGreaterThan(0)
      for (const { url } of entry.sources) {
        expect(new URL(url).protocol).toBe('https:')
        expect(new URL(url).hostname).toMatch(bankDomain)
      }
      if (entry.status === 'active') {
        expect(entry.annualFee).toBeGreaterThanOrEqual(0)
        expect(entry.benefits.length).toBeGreaterThan(0)
      } else {
        expect(entry.annualFee).toBeNull()
        expect(entry.benefits).toEqual([])
      }
    }
  })

  it('replaces stale metadata but never overwrites newer verified CMS cards or new listings', () => {
    const card = oldCard('amex-gold')
    const updated = { ...card, lastVerifiedAt: '2027-01-01T00:00:00Z' }
    const added = oldCard('new-product')
    const [reviewed, newer, unlisted] = reviewCards([card, updated, added], [], [], [])
    expect(reviewed.annualFee).toBe(8500)
    expect(reviewed.name).toContain('耀金卡')
    expect(reviewed.signUpBonus).not.toBe('舊活動')
    expect(reviewed.tags).toEqual([])
    expect(reviewed.supplementaryCardMax).not.toBe(9)
    expect(newer).toBe(updated)
    expect(unlisted).toBe(added)
  })

  it('keeps archive URLs and existing comparison indexes, and resolves reviewed relationships', async () => {
    const docs = ['esun-only', 'cathay-eva-world', 'ctbc-ana-infinite'].map(oldCard)
    vi.stubGlobal('fetch', async (url: string) => Response.json({
      docs: url.includes('credit-cards') ? docs
        : url.includes('airlines') ? [{ id: 'NH', slug: 'ana', name: '全日空' }] : [],
    }))
    const active = await getCreditCards()
    expect(active.map((c) => c.slug)).toEqual(['ctbc-ana-infinite'])
    expect(active[0].comparisonIndex).toBe(2)
    expect(await getCreditCard('esun-only')).toMatchObject({ status: 'retired', annualFee: null })
    expect(await getCreditCard('cathay-eva-world')).toMatchObject({ status: 'unmatched' })
    expect(await getCardsByAirline('NH')).toEqual(active)
    expect(await getCardsByAirline('wrong')).toEqual([])
  })

  it('uses the correct unit for policy limits in the card view and comparison', () => {
    expect(formatInsuranceAmount(50_000_000, 'zh')).toBe('NT$ 5,000 萬')
    expect(formatInsuranceAmount(10_000_000, 'zh')).toBe('NT$ 1,000 萬')
    expect(formatInsuranceAmount(12_500, 'zh')).toBe('NT$ 12,500')
    expect(formatInsuranceAmount(50_000_000, 'en')).toBe('NT$ 50 M')
  })
})
