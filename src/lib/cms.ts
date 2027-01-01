import type { Lang } from '../i18n/types'
import postTranslations from '../data/post-translations.json'
import { getCmsUrl, isFailFast, isProd } from './cms-env'
import { cardComparisonIndex } from '../data/card-comparison'
import { reviewCards } from './travel-cards'
import { cardArtwork } from './card-faces'

const CMS_API = `${getCmsUrl()}/api`

type FetchOptions = {
  where?: Record<string, unknown>
  limit?: number
  sort?: string
  depth?: number
}

type PayloadResponse<T> = {
  docs: T[]
  totalDocs?: number
  page?: number
  nextPage?: number | null
  hasNextPage?: boolean
}

class CmsFetchError extends Error {
  constructor(
    readonly collection: string,
    readonly status: number | null,
    detail?: string,
  ) {
    const cause = status === null ? 'network error' : `HTTP ${status}`
    super(
      `[cms] fetch failed for collection "${collection}" (${cause})` +
        (detail ? `: ${detail}` : ''),
    )
    this.name = 'CmsFetchError'
  }
}

/**
 * module-level memoization。key 為完整 request URL，已涵蓋
 * collection + where + sort + depth + limit，因此能區分不同查詢。
 * 快取的是 Promise，讓同一 build process 內對相同查詢的並發呼叫
 * 共用同一次 HTTP。僅在 build（PROD）時啟用，避免長時間 dev server
 * 快取造成內容過時。
 */
const requestCache = new Map<string, Promise<PayloadResponse<unknown>>>()

// 逐次逾時與重試上限。Render 免費方案的 CMS 會休眠，冷啟動可能先回 5xx 或
// 讓連線久候；因此對「網路錯誤 / 408 / 429 / 5xx」等暫時性失敗做退避重試，
// 只有連續失敗到上限才視為真失敗（在 build 觸發 fail-fast）。4xx（非 408/429）
// 屬確定性錯誤，不重試。
const REQUEST_TIMEOUT_MS = 30_000
const MAX_ATTEMPTS = 4
const RETRY_BASE_DELAY_MS = 1_500

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
export const isRetryableStatus = (s: number) => s === 408 || s === 429 || s >= 500

async function requestJson<T>(collection: string, url: string): Promise<PayloadResponse<T>> {
  const attempts = isFailFast() ? MAX_ATTEMPTS : 1
  for (let attempt = 1; ; attempt++) {
    let delay = RETRY_BASE_DELAY_MS * attempt
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    try {
      const res = await fetch(url, { signal: controller.signal })
      if (!res.ok) {
        void res.body?.cancel().catch(() => {})
        if (res.status === 429 || res.status === 503) {
          const value = res.headers.get('retry-after')?.trim()
          if (value) {
            const ms = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - Date.now()
            if (ms > 0) delay = Math.max(delay, ms)
          } else if (res.status === 429) {
            delay = 10_000 * attempt
          }
        }
        throw new CmsFetchError(collection, res.status)
      }
      // 保持倒數到最後一個位元組，避免只收到標頭就解除逾時。
      const data = await res.json()
      if (!Array.isArray(data?.docs)) throw new CmsFetchError(collection, res.status, 'invalid docs')
      return data
    } catch (err) {
      if (err instanceof SyntaxError) throw new CmsFetchError(collection, 200, 'invalid JSON')
      if (err instanceof CmsFetchError && err.status !== null && !isRetryableStatus(err.status)) throw err
      // 若上游要求等超過一分鐘，停止建置，避免提早重送。
      if (attempt >= attempts || delay > 60_000) {
        if (err instanceof CmsFetchError) throw err
        throw new CmsFetchError(collection, null, err instanceof Error ? err.message : String(err))
      }
    } finally {
      clearTimeout(timer)
    }
    await sleep(delay)
  }
}

function fetchJson<T>(
  collection: string,
  url: string,
): Promise<PayloadResponse<T>> {
  if (!isProd()) return requestJson<T>(collection, url)
  const cached = requestCache.get(url)
  if (cached) return cached as Promise<PayloadResponse<T>>
  const pending = requestJson<T>(collection, url)
  requestCache.set(url, pending as Promise<PayloadResponse<unknown>>)
  return pending
}

async function fetchCollection<T extends { id: string | number }>(collection: string, opts: FetchOptions = {}): Promise<T[]> {
  const params = new URLSearchParams({ limit: String(opts.limit ?? 100) })
  // 相同日期或名稱的文件也要有固定順序，才能跨頁讀取。
  params.set('sort', opts.sort ? opts.sort + ',id' : 'id')
  if (opts.depth !== undefined) params.set('depth', String(opts.depth))
  if (opts.where) params.set('where', JSON.stringify(opts.where))

  try {
    const docs: T[] = []
    const ids = new Set<string>()
    let total: number | undefined
    for (let page = 1; ; page++) {
      if (page > 1) params.set('page', String(page))
      const data = await fetchJson<T>(collection, `${CMS_API}/${collection}?${params}`)
      const invalid = () => new CmsFetchError(collection, 200, `inconsistent pagination on page ${page}`)
      if (data.page != null && data.page !== page) throw invalid()
      if (data.totalDocs != null) {
        if (!Number.isSafeInteger(data.totalDocs) || data.totalDocs < 0 ||
            (total !== undefined && total !== data.totalDocs)) throw invalid()
        total = data.totalDocs
      }
      for (const doc of data.docs) {
        if (doc?.id == null || ids.has(String(doc.id))) throw invalid()
        ids.add(String(doc.id))
        docs.push(doc)
      }
      const more = data.hasNextPage ?? (data.nextPage != null || (total !== undefined && docs.length < total))
      if (!more) {
        if (data.nextPage != null || (total !== undefined && docs.length !== total)) throw invalid()
        return docs
      }
      if (!data.docs.length || (total !== undefined && docs.length >= total) ||
          (data.nextPage !== undefined && data.nextPage !== page + 1)) throw invalid()
    }
  } catch (err) {
    if (isFailFast()) throw err
    console.warn(`${err instanceof Error ? err.message : String(err)} — returning [] (CMS_ALLOW_EMPTY / dev)`)
    return []
  }
}

async function fetchDoc<T>(
  collection: string,
  slug: string,
): Promise<T | null> {
  const params = new URLSearchParams({
    where: JSON.stringify({ slug: { equals: slug } }),
    limit: '1',
    depth: '1',
  })
  const url = `${CMS_API}/${collection}?${params}`
  try {
    const data = await fetchJson<T>(collection, url)
    return (data.docs[0] ?? null) as T | null
  } catch (err) {
    if (isFailFast()) throw err
    console.warn(
      `${err instanceof Error ? err.message : String(err)} — returning null (CMS_ALLOW_EMPTY / dev)`,
    )
    return null
  }
}

// ── Works ──────────────────────────────────────────────────

export type CmsWork = {
  id: string
  title: string
  slug: string
  space: 'solilium' | 'voidlane'
  date: string
  description: string
  quote?: string
  quoteAttribution?: string
  cover?: { url: string; alt?: string }
  coverUrl?: string
  tags: { id: string; tag: string }[]
  cardVariant: 'standard' | 'featured' | 'compact' | 'cinema'
  pageVariant: 'classic' | 'editorial' | 'immersive' | 'minimal'
  workType?: 'gallery' | 'article' | 'project'
  content?: unknown
  mediaGallery?: { id: string; kind: string; file?: { url: string }; src?: string; caption?: string }[]
}

/** 封面圖 URL：優先用 UploadThing 上傳的，fallback 到 coverUrl 暫存欄位 */
export function workCoverUrl(work: CmsWork): string {
  return work.cover?.url ?? work.coverUrl ?? ''
}

/** 封面圖 alt：CMS 有填寫時輸出，否則維持空字串（裝飾性圖片） */
export function workCoverAlt(work: CmsWork): string {
  return work.cover?.alt ?? ''
}

export const getWorks = (space?: 'solilium' | 'voidlane') =>
  fetchCollection<CmsWork>('works', {
    where: space ? { space: { equals: space } } : undefined,
    sort: '-date',
    depth: 1,
  })

export const getWork = (slug: string) => fetchDoc<CmsWork>('works', slug)

// ── Posts ──────────────────────────────────────────────────

export type CmsPost = {
  id: string
  title: string
  slug: string
  description: string
  date: string
  draft: boolean
  hideInBlogIndex?: boolean
  hideToc?: boolean
  bucket?: string
  cover?: { url: string; alt?: string }
  content: unknown
}

export const getPosts = (opts: { includeDrafts?: boolean } = {}) =>
  fetchCollection<CmsPost>('posts', {
    where: opts.includeDrafts ? undefined : { draft: { equals: false } },
    sort: '-date',
    depth: 1,
  })

export const getPost = (slug: string) => fetchDoc<CmsPost>('posts', slug)

/**
 * 譯文以前端 repo 的 src/data/post-translations.json 承載（不動 CMS schema）。
 * 形狀：{ [slug]: { en?: {title,description,content}, ja?: {title,description,content} } }
 * content 為 Lexical JSON。由 scripts/translate-posts.mjs（AI 初譯）產生並 commit。
 */
type PostTranslation = { title?: string; description?: string; content?: unknown }
const POST_TRANSLATIONS = postTranslations as Record<
  string,
  Partial<Record<'en' | 'ja', PostTranslation>>
>

/**
 * 取單篇文章在指定語系的標題／摘要／內文。
 * zh 直接回原文；en/ja 讀 post-translations.json，任一欄為空則 fallback 中文原文。
 */
export function localizedPost(
  post: CmsPost,
  lang: Lang,
): { title: string; description: string; content: unknown } {
  if (lang === 'zh') {
    return { title: post.title, description: post.description, content: post.content }
  }
  const t = POST_TRANSLATIONS[post.slug]?.[lang]
  return {
    title: t?.title && t.title.trim() ? t.title : post.title,
    description: t?.description && t.description.trim() ? t.description : post.description,
    content: t?.content != null && t.content !== '' ? t.content : post.content,
  }
}

// ── Pages ──────────────────────────────────────────────────

export type CmsPage = {
  id: string
  pageKey: 'home' | 'solilium' | 'voidlane'
  hero?: { kicker?: string; line1?: string; line2?: string; tag?: string; description?: string }
  about?: { title?: string; lead?: string; second?: string }
  quoteBand?: string
  quoteBandAttr?: string
  tagline?: string
  magneticLabel?: string
}

export const getPage = (key: CmsPage['pageKey']) => fetchDoc<CmsPage>('pages', key)

// ── Travel: Credit Cards ──────────────────────────────────

export type CmsCardNetwork = 'visa' | 'mastercard' | 'jcb' | 'amex'
export type CmsBenefitType =
  | 'lounge'
  | 'miles'
  | 'priority-boarding'
  | 'upgrade'
  | 'baggage'
  | 'insurance'
  | 'airport-transfer'
  | 'airline-membership'
  | 'flight-discount'
  | 'duty-free-discount'
  | 'cashback'
  | 'hotel'
  | 'airport-parking'
  | 'other'

export type CmsAnnualFeeWaivable = 'yes' | 'no' | 'unknown'

export type CmsCardBenefit = {
  id: string
  benefitType: CmsBenefitType
  title: string
  description?: string
  conditions?: string
  guestPolicy?: string
  supplementaryCardEligible?: boolean
  requirePhysicalCard?: boolean
  insuranceTravel?: number
  insuranceOverseas?: number
  insuranceFlightDelay?: number
  insuranceBaggageDelay?: number
  insuranceBaggageLost?: number
  insuranceTripCancel?: number
  airline?: CmsAirline | string
  lounge?: CmsLounge | string
  program?: (CmsProgram | string)[]
}

export type CmsCreditCard = {
  id: string
  name: string
  slug: string
  bank: string
  image?: { url: string; filename?: string; alt?: string; sourceUrl?: string; credit?: string }
  annualFee: number
  annualFeeNote?: string
  annualFeeWaivable?: CmsAnnualFeeWaivable
  supplementaryCardFee?: number
  supplementaryCardMax?: number
  cardNetwork: CmsCardNetwork
  officialUrl?: string
  lastVerifiedAt?: string
  sources?: { label: string; url: string }[]
  comparisonIndex?: number
  tags: { id: string; tag: string }[]
  benefits: CmsCardBenefit[]
  description?: string
  signUpBonus?: string
  renewalBonus?: string
}

export async function getCardDirectory() {
  const [cards, airlines, lounges, programs] = await Promise.all([
    fetchCollection<CmsCreditCard>('credit-cards', { sort: 'bank,name', depth: 2 }),
    getAirlines(), getLounges(), getPrograms(),
  ])
  return reviewCards(cards, airlines, lounges, programs)
    .map((card, i) => ({ ...card, ...cardArtwork(card), comparisonIndex: cardComparisonIndex(card.slug, i) }))
}

export const getCreditCards = async (opts?: { bank?: string }) =>
  (await getCardDirectory()).filter((card) => card.annualFee !== null)
    .filter((card) => !opts?.bank || opts.bank === card.bank)

export const getCreditCard = async (slug: string) =>
  (await getCardDirectory()).find((card) => card.slug === slug) ?? null

// ── Travel: Airlines ──────────────────────────────────────

export type CmsAlliance = 'star-alliance' | 'oneworld' | 'skyteam' | 'none'

export type CmsAirline = {
  id: string
  name: string
  slug: string
  iataCode: string
  alliance: CmsAlliance
  logo?: { url: string; alt?: string }
  description?: string
}

export const getAirlines = () =>
  fetchCollection<CmsAirline>('airlines', { sort: 'name', depth: 1 })

export const getAirline = (slug: string) =>
  fetchDoc<CmsAirline>('airlines', slug)

// ── Travel: Lounges ───────────────────────────────────────

export type CmsLounge = {
  id: string
  name: string
  slug: string
  airport: string
  airportCode: string
  terminal?: string
  location?: string
  openingHours?: string
  network?: string
  images?: { id: string; image: { url: string; alt?: string } }[]
  description?: string
}

export const getLounges = (opts?: { airportCode?: string }) =>
  fetchCollection<CmsLounge>('lounges', {
    where: opts?.airportCode
      ? { airportCode: { equals: opts.airportCode } }
      : undefined,
    sort: 'airportCode,name',
    depth: 1,
  })

export const getLounge = (slug: string) =>
  fetchDoc<CmsLounge>('lounges', slug)

// ── Travel: Cross-references ──────────────────────────────

export const getCardsByAirline = async (airlineId: string) =>
  (await getCreditCards()).filter((card) => card.benefits.some(({ airline }) =>
    (typeof airline === 'string' ? airline : airline?.id) === airlineId))

export const getCardsByLounge = async (loungeId: string) =>
  (await getCreditCards()).filter((card) => card.benefits.some(({ lounge }) =>
    (typeof lounge === 'string' ? lounge : lounge?.id) === loungeId))

// ── Travel: Programs / Networks ───────────────────────

export type CmsProgramType = 'lounge-network' | 'hotel-program' | 'airline-alliance'

export type CmsProgram = {
  id: string
  name: string
  slug: string
  programType: CmsProgramType
  logo?: { url: string; alt?: string }
  website?: string
  summary: string
  content?: unknown
  highlights: { id: string; text: string }[]
}

export const getPrograms = (opts?: { programType?: CmsProgramType }) =>
  fetchCollection<CmsProgram>('programs', {
    where: opts?.programType
      ? { programType: { equals: opts.programType } }
      : undefined,
    sort: 'programType,name',
    depth: 1,
  })

export const getProgram = (slug: string) =>
  fetchDoc<CmsProgram>('programs', slug)

// ── Konbini: 超商／連鎖店評價 ──────────────────────────────

export type KonbiniCountry = 'taiwan' | 'japan'
export type KonbiniStoreType =
  | 'convenience'
  | 'supermarket'
  | 'restaurant'
  | 'drink'
  | 'bakery'
  | 'other'
export type KonbiniCategory =
  | 'onigiri'
  | 'bento'
  | 'hotfood'
  | 'dessert'
  | 'bread'
  | 'drink'
  | 'snack'
  | 'frozen'
  | 'other'
export type KonbiniCurrency = 'TWD' | 'JPY'
export type KonbiniReviewStatus = 'pending' | 'approved' | 'rejected' | 'hidden'

export type KonbiniChain = {
  id: string
  name: string
  slug: string
  country: KonbiniCountry
  storeType: KonbiniStoreType
  logo?: { url: string; alt?: string }
  website?: string
  description?: string
}

export type KonbiniReview = {
  id: string
  product: KonbiniProduct | string
  rating: number
  title?: string
  body?: string
  photos?: { id: string; image?: { url: string; alt?: string } }[]
  price?: number
  currency?: KonbiniCurrency
  store?: string
  country?: KonbiniCountry
  authorName?: string
  status: KonbiniReviewStatus
  submittedAt?: string
}

export type KonbiniProduct = {
  id: string
  name: string
  slug: string
  chain?: KonbiniChain | string
  country: KonbiniCountry
  category: KonbiniCategory
  cover?: { url: string; alt?: string }
  price?: number
  currency?: KonbiniCurrency
  featured?: boolean
  description?: string
  /** 由 build 時聚合已核准評價塞入（CMS 端不存在此欄位） */
  reviews?: KonbiniReview[]
}

export const getKonbiniChains = (opts?: { country?: KonbiniCountry }) =>
  fetchCollection<KonbiniChain>('konbini-chains', {
    where: opts?.country ? { country: { equals: opts.country } } : undefined,
    sort: 'name',
    depth: 1,
  })

export const getKonbiniChain = (slug: string) =>
  fetchDoc<KonbiniChain>('konbini-chains', slug)

export const getKonbiniProducts = (opts?: {
  country?: KonbiniCountry
  category?: KonbiniCategory
}) =>
  fetchCollection<KonbiniProduct>('konbini-products', {
    where: {
      ...(opts?.country ? { country: { equals: opts.country } } : {}),
      ...(opts?.category ? { category: { equals: opts.category } } : {}),
    },
    sort: '-featured,name',
    depth: 1,
  })

export const getKonbiniProduct = (slug: string) =>
  fetchDoc<KonbiniProduct>('konbini-products', slug)

/** 已核准的評價；depth 1 讓 product 關聯帶回 slug 以便分組。 */
export const getApprovedKonbiniReviews = () =>
  fetchCollection<KonbiniReview>('konbini-reviews', {
    where: { status: { equals: 'approved' } },
    sort: '-submittedAt',
    depth: 1,
    limit: 1000,
  })

/** 從評價取商品 id（product 可能是關聯物件或裸 id）。 */
export function reviewProductId(review: KonbiniReview): string {
  return typeof review.product === 'string' ? review.product : review.product?.id
}

/** 平均星等（無評價回 0）。 */
export function averageRating(reviews: KonbiniReview[]): number {
  if (!reviews.length) return 0
  return reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length
}
