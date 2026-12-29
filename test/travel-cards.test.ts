import { describe, it, expect, afterEach, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import faces from '../src/data/card-faces.json'
import { cardComparisonIndex } from '../src/data/card-comparison'
import { cardReviews } from '../src/data/card-reviews'
import { cardArtwork } from '../src/lib/card-faces'
import { getCardsByAirline, getCreditCard, getCreditCards, type CmsCreditCard } from '../src/lib/cms'
import { reviewCards } from '../src/lib/travel-cards'
import { formatInsuranceAmount } from '../src/lib/travel-amount'

const oldCard = (slug: string): CmsCreditCard => ({
  id: slug, slug, name: slug, bank: '測試銀行', cardNetwork: 'visa', annualFee: 999,
  tags: [{ id: '1', tag: '舊標籤' }], signUpBonus: '舊活動', supplementaryCardMax: 9,
  benefits: [{ id: 'old', benefitType: 'miles', airline: 'wrong', title: '過期優惠' }],
})

describe('travel card faces', () => {
  it('serves each documented face from a local WebP at the published route', () => {
    for (const [slug, source] of Object.entries(faces)) {
      expect(cardReviews[slug]?.status).toMatch(/^(active|retired)$/)
      expect(new URL(source.image).protocol).toBe('https:')
      const { image } = cardArtwork(oldCard(slug))
      expect(image?.sourceUrl).toEqual(source.page)
      expect(image?.url).toBe(`/zh/travel/faces/${slug}.webp`)
      const asset = readFileSync(`public${image!.url}`)
      expect(asset.toString('ascii', 8, 12)).toBe('WEBP')
    }
  })

  it('keeps local sources for matching Payload mirrors only', () => {
    const card = oldCard('sinopac-dawho')
    const image = { url: 'https://example.test/api/media/file/face.webp', filename: 'travel-face-sinopac-dawho.webp' }
    expect(cardArtwork({ ...card, image })).toEqual(cardArtwork(card))
    const replacement = { url: 'https://example.test/api/media/file/media-123.webp', filename: 'media-123.webp' }
    const uploaded = { ...card, image: replacement }
    const result = { ...uploaded, ...cardArtwork(uploaded) }
    expect(result.image).toEqual(replacement)
    expect(result.cardNetwork).toBe('visa')
  })

  it('keeps CMS uploads and never borrows a face from a different tier', () => {
    const uploaded = { ...oldCard('ctbc-ana-infinite'), image: { url: '/new.webp' } }
    expect(cardArtwork(uploaded)).toEqual({})
    for (const slug of ['fubon-amiles-classic', 'cathay-eva-world', 'cathay-eva-titanium', 'new-card']) {
      expect(cardArtwork(oldCard(slug))).toEqual({})
    }
    expect(cardArtwork(oldCard('sinopac-dawho')).cardNetwork).toBe('visa')
  })
})

describe('travel card reviews', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('keeps an official reference and a dated decision for each listing', () => {
    const entries = Object.values(cardReviews)
    expect(entries).toHaveLength(70)
    expect(entries.filter((r) => r.status === 'active')).toHaveLength(67)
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
    expect(active[0].comparisonIndex).toBe(0)
    expect(await getCreditCard('esun-only')).toMatchObject({ status: 'retired', annualFee: null })
    expect(await getCreditCard('cathay-eva-world')).toMatchObject({ status: 'unmatched' })
    expect(await getCardsByAirline('NH')).toEqual(active)
    expect(await getCardsByAirline('wrong')).toEqual([])
  })

  it('keeps published comparison links stable when a new card sorts ahead of an old one', async () => {
    const docs = ['ctbc-ana-business-signature', 'ctbc-ana-infinite', 'yuanta-diamond', 'unreviewed'].map(oldCard)
    vi.stubGlobal('fetch', async (url: string) => Response.json({
      docs: url.includes('credit-cards') ? docs : [],
    }))
    const cards = await getCreditCards()
    expect(cards.map((c) => c.comparisonIndex)).toEqual([53, 0, 6, 73])
    const slots = Object.keys(cardReviews).map((slug, i) => cardComparisonIndex(slug, i))
    expect(slots.sort((a, b) => a - b)).toEqual(Array.from({ length: 70 }, (_, i) => i))
  })

  it('separates paid services, restricted products and benefits specific to each tier', () => {
    const cards = Object.keys(cardReviews).map(oldCard)
    const reviewed = reviewCards(cards, [], [], [{ id: 'MB', slug: 'marriott-bonvoy', name: 'Marriott Bonvoy', programType: 'hotel-program', summary: '飯店會籍', highlights: [] }])
    const bySlug = new Map(reviewed.map((c) => [c.slug, c]))
    expect(bySlug.get('ctbc-marriott-prestige-limited')?.annualFeeNote).toContain('邀約')
    const signature = bySlug.get('ctbc-marriott-signature')
    expect(signature?.benefits.some((b) => b.benefitType === 'lounge')).toBe(false)
    expect(signature?.benefits[0].program).toMatchObject([{ id: 'MB' }])
    expect(bySlug.get('taishin-cathay-basic-titanium')?.annualFee).toBe(0)
    expect(bySlug.get('taishin-cathay-titanium')?.annualFee).toBe(2400)
    const legacy = reviewed.filter((c) => c.slug.startsWith('fubon-amiles-'))
    expect(legacy.map((c) => c.annualFee)).toEqual([800, 1200, 1500])
    expect(legacy.every((c) => c.name.includes('停止受理申請'))).toBe(true)
  })

  it('uses the correct unit for policy limits in the card view and comparison', () => {
    expect(formatInsuranceAmount(50_000_000, 'zh')).toBe('NT$ 5,000 萬')
    expect(formatInsuranceAmount(10_000_000, 'zh')).toBe('NT$ 1,000 萬')
    expect(formatInsuranceAmount(12_500, 'zh')).toBe('NT$ 12,500')
    expect(formatInsuranceAmount(50_000_000, 'en')).toBe('NT$ 50 M')
  })
})
