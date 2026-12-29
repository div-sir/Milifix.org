import { describe, expect, it } from 'vitest'
import { benefitChanges, changesFor, railChanges } from '../src/data/benefit-changes'
import { cardReviews } from '../src/data/card-reviews'

describe('TRAVEL 2027 comparisons', () => {
  it('uses active card IDs and links the comparison to official terms', () => {
    const keys = new Set<string>()
    for (const change of [...benefitChanges, ...railChanges]) {
      expect(change.period).toContain('2027')
      expect(change.before).not.toEqual(change.after)
      expect(change.summary.trim().length).toBeGreaterThan(0)
      expect(change.references.length).toBeGreaterThan(0)
      expect(change.cards.length).toBeGreaterThan(0)
      for (const ref of change.references) expect(new URL(ref.url).protocol).toBe('https:')
      for (const slug of change.cards) {
        expect(cardReviews[slug]?.status, slug).toBe('active')
        const key = slug + '/' + change.title
        expect(keys.has(key), key).toBe(false)
        keys.add(key)
      }
    }
  })

  it('distinguishes shared upgrade rules from card-specific changes', () => {
    const titles = (slug: string) => changesFor(slug).map(change => change.title)
    expect(titles('fubon-costco-world')).toEqual(['高鐵商務升等終止'])
    expect(titles('fubon-j-card')).toEqual(['澳紐交易回饋', '高鐵商務升等終止'])
    expect(titles('fubon-amiles-platinum')).toEqual(['澳紐交易回饋'])
    expect(titles('esun-starlux-world')).toEqual(['連假機場接送加價'])
    expect(titles('cathay-asiamiles-world')).toEqual([])
    expect(titles('taishin-cathay-world')).toContain('海外全程傷害醫療')
    expect(titles('taishin-cathay-world')).not.toContain('旅平險與海外全程險')
    expect(titles('taishin-cathay-titanium')).toContain('旅平險與海外全程險')
    expect(titles('taishin-cathay-basic-titanium')).not.toContain('旅平險與海外全程險')
    expect(titles('amex-credit-platinum')).toEqual([])
    expect(titles('amex-platinum')).not.toContain('長榮續卡升等')
    expect(titles('amex-eva-platinum')).toContain('長榮續卡升等')
  })

  it('does not flag expiry dates or unrelated point transfers', () => {
    expect(changesFor('taishin-distinguished-infinite').some(c => c.match?.test('2027 年公告機場外圍停車 12 次'))).toBe(false)
    expect(changesFor('cathay-cube').some(c => c.match?.test('小樹點可轉航空哩程或飯店積分'))).toBe(false)
    expect(changesFor('dbs-insignia').some(c => c.match?.test('台灣高鐵每月 2 張商務車廂升等'))).toBe(true)
  })
})
