import faces from '../data/card-faces.json'
import type { CmsCreditCard } from './cms'

type FaceSource = {
  page: string
  credit?: string
  network?: string
}
const sources: Record<string, FaceSource> = faces

// Never infer a face from a bank or product family. Tiers can look very similar.
export function cardArtwork(
  card: Pick<CmsCreditCard, 'slug' | 'bank' | 'image'>,
): Partial<Pick<CmsCreditCard, 'image' | 'cardNetwork'>> {
  if (!Object.hasOwn(sources, card.slug)) return {}
  const source = sources[card.slug]
  // The issuer's network is independent of which image an editor selected.
  const network = source.network === 'visa' ? { cardNetwork: 'visa' as const } : {}
  // The CMS mirror uses the exact same files. Keep the local URL for those
  // images so a sleeping CMS never blocks the list or drops source credits.
  if (card.image?.url && card.image.filename !== `travel-face-${card.slug}.webp`) return network

  return {
    image: {
      url: `/zh/travel/faces/${card.slug}.webp`,
      sourceUrl: source.page,
      credit: source.credit ?? card.bank,
    },
    ...network,
  }
}
