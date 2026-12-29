import type { CmsAirline, CmsCardBenefit, CmsCreditCard, CmsLounge, CmsProgram } from './cms'
import { cardReviews } from '../data/card-reviews'

type ReviewedBenefit = Omit<CmsCardBenefit, 'id' | 'airline' | 'lounge' | 'program'> & {
  airlineSlug?: string
  loungeSlug?: string
  programSlugs?: string[]
}

export type CardReview = Pick<CmsCreditCard,
  'supplementaryCardFee' | 'supplementaryCardMax' | 'signUpBonus' | 'renewalBonus'
> & Partial<Pick<CmsCreditCard, 'name' | 'cardNetwork'>> & {
  verifiedAt: string
  sources: [{ label: string; url: string }, ...{ label: string; url: string }[]]
  description: string
  annualFeeNote: string
  annualFeeWaivable: 'yes' | 'no' | 'unknown'
} & (
  | { status: 'active'; annualFee: number; benefits: [ReviewedBenefit, ...ReviewedBenefit[]] }
  | { status: 'unmatched' | 'retired'; annualFee: null; benefits: [] }
)

export type ArchivedCard = Omit<CmsCreditCard, 'annualFee'> & {
  annualFee: null
  status: 'unmatched' | 'retired'
}

export function archiveLabel(card: ArchivedCard) {
  return card.status === 'retired' ? '已終止發行' : '卡別待確認'
}

// A review replaces a complete benefit set. Keep CMS identity and artwork,
// but never combine an old welcome offer or a relationship with new terms.
export function reviewCards(
  cards: CmsCreditCard[],
  airlines: CmsAirline[],
  lounges: CmsLounge[],
  programs: CmsProgram[],
): (CmsCreditCard | ArchivedCard)[] {
  const byAirline = new Map(airlines.map((item) => [item.slug, item]))
  const byLounge = new Map(lounges.map((item) => [item.slug, item]))
  const byProgram = new Map(programs.map((item) => [item.slug, item]))
  return cards.map((card) => {
    const review = cardReviews[card.slug]
    if (!review || (card.lastVerifiedAt && Date.parse(card.lastVerifiedAt) >= Date.parse(review.verifiedAt))) {
      return card
    }
    const { verifiedAt, status, annualFee, benefits, ...terms } = review
    const base = {
      id: card.id, bank: card.bank, slug: card.slug, image: card.image,
      name: card.name, cardNetwork: card.cardNetwork, tags: [],
      ...terms,
      lastVerifiedAt: verifiedAt, officialUrl: terms.sources[0].url,
    }
    if (status !== 'active') return { ...base, status, annualFee, benefits: [] }
    return {
      ...base, annualFee,
      benefits: benefits.map(({ airlineSlug, loungeSlug, programSlugs, ...benefit }, i) => ({
        ...benefit,
        id: `${card.slug}-${i}`,
        airline: airlineSlug ? byAirline.get(airlineSlug) : undefined,
        lounge: loungeSlug ? byLounge.get(loungeSlug) : undefined,
        program: programSlugs?.flatMap((slug) => byProgram.get(slug) ?? []),
      })),
    }
  })
}
