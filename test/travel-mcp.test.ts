import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import fs from 'node:fs/promises'
import { join } from 'node:path'
import { changesFor } from '../src/data/benefit-changes'
import { cardReviews } from '../src/data/card-reviews'
import type { CmsCreditCard } from '../src/lib/cms'
import { reviewCards } from '../src/lib/travel-cards'
import { mcpPost } from '../src/lib/mcp-http.js'
import { travelMcpData } from '../src/lib/travel-mcp-data'
import { createTravelServer } from '../src/lib/travel-mcp.js'

const banks: Record<string, string> = {
  amex: '美國運通', cathay: '國泰世華', ctbc: '中國信託', dbs: '星展銀行',
  esun: '玉山銀行', fubon: '台北富邦', hsbc: '匯豐銀行', sc: '渣打銀行',
  sinopac: '永豐銀行', taishin: '台新銀行', union: '聯邦銀行', yuanta: '元大銀行',
}
const seeds: CmsCreditCard[] = Object.keys(cardReviews).map(slug => ({
  id: 'private', slug, name: slug, bank: banks[slug.split('-')[0]],
  annualFee: 0, cardNetwork: 'visa', benefits: [], tags: [],
}))
const directory = reviewCards(seeds, [], [], []).filter(c => c.annualFee !== null)
const data = travelMcpData(directory)
const post = mcpPost(() => createTravelServer(async () => data), 'TRAVEL')
const clients: Client[] = []
async function connect(handler = post, path = '/mcp/travel') {
  const client = new Client({ name: 'test', version: '1.0' })
  clients.push(client)
  await client.connect(new StreamableHTTPClientTransport(new URL('https://milifix.com' + path), {
    fetch: async (input, init) => handler(new Request(input, init)),
  }))
  return client
}
afterEach(async () => {
  await Promise.all(clients.splice(0).map(client => client.close()))
  vi.restoreAllMocks()
})
const call = async (client: Client, name: string, args = {}): Promise<any> => client.callTool({ name, arguments: args })

describe('TRAVEL MCP', () => {
  it('projects every comparable tier, known benefits and issuer references without internal fields', () => {
    expect(data.cards).toHaveLength(67)
    expect(data.cards.flatMap(c => c.benefits)).toHaveLength(403)
    expect(data.cards.filter(c => c.changes2027.length)).toHaveLength(44)
    expect(data.cards.flatMap(c => c.changes2027)).toHaveLength(68)
    for (const c of data.cards) {
      expect(c.sources[0].url).toEqual(cardReviews[c.slug].sources[0].url)
      expect(c.changes2027.map(x => x.title)).toEqual(changesFor(c.slug).map(x => x.title))
      expect(c.changes2027.every(x => x.references.some(r => r.publisher !== '台灣高鐵'))).toBe(true)
      expect(c).not.toHaveProperty('id')
      expect(c.benefits.some(b => 'id' in b)).toBe(false)
    }
    const tampered = { ...directory[0], officialUrl: 'https://www.fubon.com.invalid/credit' }
    expect(() => travelMcpData([tampered])).toThrow()
    expect(() => travelMcpData([{ ...directory[0], bank: '其他銀行' }])).toThrow()
  })

  it('routes both the public and internal paths to four read-only tools and keeps shrine tools separate', async () => {
    const { POST } = await import('../api/shrine-map/[action].js')
    const { rewrites } = JSON.parse(readFileSync('vercel.json', 'utf8'))
    for (const path of ['/mcp/travel', '/mcp/travel/']) {
      const dest = rewrites.find((r: { source: string }) => r.source === path).destination
      for (const url of [path, dest]) {
        const { tools } = await (await connect(POST, url)).listTools()
        expect(tools.map(t => t.name)).toEqual(['search_credit_cards', 'get_credit_card', 'compare_credit_cards', 'list_2027_changes'])
        expect(tools.every(t => t.annotations?.readOnlyHint && t.annotations.destructiveHint === false)).toBe(true)
      }
    }
    const shrine = await connect(POST, '/mcp/shrine.map')
    expect((await shrine.listTools()).tools.map(t => t.name)).toContain('search_shrines')
  })

  it('serves tool calls from the packaged snapshot without making an external request', async () => {
    const { POST } = await import('../api/shrine-map/[action].js')
    const { functions } = JSON.parse(readFileSync('vercel.json', 'utf8'))
    const path = functions['api/shrine-map/*.js'].includeFiles
    const client = await connect(POST)
    const read = vi.spyOn(fs, 'readFile').mockResolvedValue(JSON.stringify(data))
    const http = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected fetch'))
    expect((await call(client, 'search_credit_cards')).structuredContent.total).toBe(67)
    expect((await call(client, 'list_2027_changes')).structuredContent.total).toBe(44)
    expect(read).toHaveBeenCalledWith(join(process.cwd(), path), 'utf8')
    expect(read).toHaveBeenCalledTimes(1)
    expect(http).not.toHaveBeenCalled()
  })

  it('paginates all cards, combines filters and includes links even in summaries', async () => {
    const client = await connect()
    const keys = new Set<string>()
    let offset: number | null = 0
    while (offset !== null) {
      const result = await call(client, 'search_credit_cards', { offset })
      expect(JSON.parse(result.content[0].text)).toEqual(result.structuredContent)
      for (const c of result.structuredContent.cards) {
        expect(c.officialUrl).toBe(cardReviews[c.slug].sources[0].url)
        keys.add(c.slug)
      }
      offset = result.structuredContent.nextOffset
    }
    expect(keys.size).toBe(67)
    const { structuredContent: matches } = await call(client, 'search_credit_cards', {
      bank: '玉山', query: 'STARLUX', benefitType: 'airport-transfer', maxAnnualFee: 6000, changedOnly: true,
    })
    expect(matches.cards.map((c: any) => c.slug)).toEqual(['esun-starlux-world'])
    expect((await call(client, 'search_credit_cards', { query: '中信 機場接送', limit: 1 })).structuredContent.cards[0].bank).toBe('中國信託')
  })

  it('keeps baseline and dated changes separate and compares aligned benefits in caller order', async () => {
    const client = await connect()
    const slugs = ['esun-starlux-titanium', 'esun-starlux-world']
    const detail = (await call(client, 'get_credit_card', { slug: slugs[1] })).structuredContent
    expect(detail.card.benefits.length).toBeGreaterThan(0)
    expect(detail.card.changes2027[0]).toMatchObject({
      title: '連假機場接送加價', period: '2027 年 7 月起',
      before: expect.any(String), after: expect.any(String), note: expect.any(String),
      references: [expect.objectContaining({ publisher: '玉山銀行' })],
    })
    const { structuredContent: compare } = await call(client, 'compare_credit_cards', { slugs, benefitType: 'airport-transfer' })
    expect(compare.cards.map((c: any) => c.slug)).toEqual(slugs)
    expect(compare.compareUrl).toBe(data.url + '?compare=' + slugs.join(','))
    expect(compare.cards[0].changes2027).toEqual([])
    expect(compare.cards[1].changes2027).toEqual(detail.card.changes2027)
    expect(compare.rows).toHaveLength(1)
    expect(compare.rows[0].values[0].benefits).toEqual([])
    expect(compare.rows[0].values[1].benefits[0].conditions).toBeTruthy()
    expect(compare.notice).toContain('未收錄')
  })

  it('counts affected cards separately from changes and scopes results by card and topic', async () => {
    const client = await connect()
    const changes = (args = {}) => call(client, 'list_2027_changes', args)
    expect((await changes()).structuredContent).toMatchObject({ total: 44, changeCount: 68, nextOffset: 5 })
    expect((await changes({ slug: 'cathay-asiamiles-world' })).structuredContent.total).toBe(0)
    const result = (await changes({ bank: '玉山', query: '高鐵' })).structuredContent
    expect(result).toMatchObject({ total: 1, changeCount: 1 })
    expect(result.cards[0].changes2027[0].references.map((r: any) => r.publisher)).toContain('台灣高鐵')
  })

  it('rejects bad slugs, duplicate cards, unbounded pages and unavailable snapshots', async () => {
    const client = await connect()
    for (const slugs of [['bad', 'esun-world'], ['esun-world', 'esun-world'], ['esun-world'], Array(5).fill('esun-world')])
      expect((await call(client, 'compare_credit_cards', { slugs })).isError).toBe(true)
    expect((await call(client, 'list_2027_changes', { slug: 'bad' })).isError).toBe(true)
    expect((await call(client, 'search_credit_cards', { limit: 9999 })).isError).toBe(true)
    const down = await connect(mcpPost(() => createTravelServer(async () => ({ cards: [] })), 'TRAVEL'))
    expect((await call(down, 'search_credit_cards')).isError).toBe(true)
  })
})
