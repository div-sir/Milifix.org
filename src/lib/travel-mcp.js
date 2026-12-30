import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

const slug = z.string().trim().min(1).max(100).describe("Exact card slug from search_credit_cards.");
const query = z.string().trim().min(1).max(100).optional().describe("All space-separated keywords must match. Use Traditional Chinese, a product name or a slug.");
const bank = z.string().trim().min(1).max(30).optional().describe("Issuer name or abbreviation, e.g. 玉山, 中信, HSBC.");
const benefitType = z.enum([
  "lounge", "miles", "priority-boarding", "upgrade", "baggage", "insurance", "airport-transfer",
  "airline-membership", "flight-discount", "duty-free-discount", "cashback", "hotel", "airport-parking", "other",
]).optional().describe("Category of the published base benefits. 2027 changes are reported separately.");
const offset = z.number().int().nonnegative().default(0);
const notice = "金額以新臺幣為主。請核對卡等、適用期間及消費門檻，依發卡機構最新公告為準。未收錄的權益或異動不代表沒有，請勿將到期優惠推算至 2027 年。";
const refuse = (text) => ({ isError: true, content: [{ type: "text", text }] });

function normalize(value) {
  return value.normalize("NFKC").toLowerCase().replaceAll("臺", "台").replaceAll("里程", "哩程").replace(/\s+/g, "");
}

function matches(terms, parts) {
  if (!terms) return true;
  const text = normalize(parts.filter(Boolean).join("|"));
  return terms.split(/\s+/).every(word => text.includes(normalize(word)));
}

function issuerNames(card) {
  const alias = { 中國信託: "中信", 國泰世華: "國泰", 台北富邦: "富邦" }[card.bank];
  return [card.bank, alias, card.slug.split("-")[0]];
}

function searchText(card) {
  const keywords = { "airport-transfer": "機場接送", lounge: "機場貴賓室", "airport-parking": "機場停車" };
  return [card.slug, ...issuerNames(card), card.name, card.network, card.description,
    ...card.benefits.flatMap(b => [b.type, b.label, keywords[b.type], b.title, b.description, b.conditions,
      b.airline, b.lounge, ...(b.programs ?? [])]),
    ...card.changes2027.flatMap(c => [c.title, c.summary])];
}

// Keep source links and dates even in compact search results and filtered change lists.
function identity({ slug, name, bank, url, lastVerifiedAt, sources }) {
  return { slug, name, bank, url, lastVerifiedAt, officialUrl: sources[0].url };
}

function page(items, offset, limit) {
  return {
    total: items.length, offset,
    nextOffset: offset + limit < items.length ? offset + limit : null,
    cards: items.slice(offset, offset + limit),
  };
}

export function createTravelServer(load) {
  const server = new McpServer(
    { name: "milifix-travel", title: "Milifix TRAVEL 台灣信用卡", version: "1.0.0" },
    { instructions: "搜尋台灣信用卡時先用 search_credit_cards 取得正確卡等及 slug。引用每張卡的 officialUrl 或 sources，異動另引 references 並註明公告單位。分開說明原權益與 2027 生效期間、門檻和例外。不要將共用公告歸給其他銀行。" + notice },
  );
  function tool(name, title, description, fields, run) {
    server.registerTool(name, {
      title, description, inputSchema: z.strictObject(fields),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      _meta: { securitySchemes: [{ type: "noauth" }] },
    }, async (input) => {
      let data;
      try {
        data = await load();
        if (!data?.cards?.length) throw new Error("Empty directory");
      } catch {
        return refuse("TRAVEL 信用卡資料暫時無法讀取，請稍後重試。");
      }
      const result = run(input, data);
      if (result.isError) return result;
      const body = { ...result, changesCheckedOn: data.changesCheckedOn, notice };
      return { content: [{ type: "text", text: JSON.stringify(body) }], structuredContent: body };
    });
  }

  tool("search_credit_cards", "搜尋旅遊信用卡",
    "Search Taiwan credit cards by issuer, card, keyword, base benefit category, annual fee in TWD or recorded 2027 changes. Use nextOffset for more. Call get_credit_card for eligibility, conditions and bank sources.",
    { query, bank, benefitType, maxAnnualFee: z.number().int().nonnegative().optional(),
      changedOnly: z.boolean().default(false), offset, limit: z.number().int().min(1).max(20).default(10) },
    ({ query, bank, benefitType, maxAnnualFee, changedOnly, offset, limit }, { cards }) => {
      const matchesFilter = cards.filter(c =>
        matches(bank, issuerNames(c)) && (!query || matches(query, searchText(c))) &&
        (maxAnnualFee === undefined || c.annualFee <= maxAnnualFee) &&
        (!benefitType || c.benefits.some(b => b.type === benefitType)) &&
        (!changedOnly || c.changes2027.length));
      return page(matchesFilter.map(c => ({
        ...identity(c), annualFee: c.annualFee, annualFeeWaivable: c.annualFeeWaivable,
        benefitTypes: [...new Set(c.benefits.map(b => b.type))],
        changeTitles2027: c.changes2027.map(change => change.title),
      })), offset, limit);
    });

  const unknown = () => refuse("找不到指定卡別，請先用 search_credit_cards 確認卡名與 slug。");
  tool("get_credit_card", "查詢單卡權益與 2027 異動",
    "Get all published benefits, eligibility, fees, bonuses, issuer sources and 2027 before/after changes for one exact card tier.",
    { slug }, ({ slug }, { cards }) => {
      const card = cards.find(c => c.slug === slug);
      return card ? { card } : unknown();
    });

  tool("compare_credit_cards", "比較信用卡權益",
    "Compare 2–4 distinct card slugs in the supplied order. Rows align base benefits by category. The cards include fees, bank sources and all recorded 2027 changes even when a category is selected. Empty cells mean no data.",
    { slugs: z.array(slug).min(2).max(4), benefitType },
    ({ slugs, benefitType }, { cards, url }) => {
      if (new Set(slugs).size !== slugs.length) return refuse("請選擇 2 至 4 張不同的信用卡。");
      const selected = slugs.map(key => cards.find(c => c.slug === key));
      if (selected.some(c => !c)) return unknown();
      const types = benefitType ? [benefitType] : [...new Set(selected.flatMap(c => c.benefits.map(b => b.type)))];
      return {
        compareUrl: url + "?compare=" + slugs.join(","),
        cards: selected.map(({ benefits: _benefits, ...card }) => card),
        rows: types.map(type => ({
          type,
          values: selected.map(c => ({ slug: c.slug, benefits: c.benefits.filter(b => b.type === type) })),
        })),
      };
    });

  tool("list_2027_changes", "查詢 2027 年權益異動",
    "List recorded 2027 changes by affected card, issuer or topic (e.g. 高鐵, 接送). Includes effective periods, before/after, exceptions, issuer URLs and announcement publishers. total counts matching cards, changeCount counts card/change pairs. Page using nextOffset.",
    { slug: slug.optional(), bank, query, offset, limit: z.number().int().min(1).max(8).default(5) },
    ({ slug, bank, query, offset, limit }, { cards, url }) => {
      if (slug && !cards.some(c => c.slug === slug)) return unknown();
      const affected = [];
      let changeCount = 0;
      for (const c of cards) {
        if ((slug && c.slug !== slug) || !matches(bank, issuerNames(c))) continue;
        const changes2027 = c.changes2027.filter(change => matches(query, [
          ...issuerNames(c), c.name, c.slug, change.title, change.period, change.summary,
          change.before, change.after, change.note,
        ]));
        if (!changes2027.length) continue;
        affected.push({ ...identity(c), changes2027 });
        changeCount += changes2027.length;
      }
      return { ...page(affected, offset, limit), changeCount, url: url + "#changes-2027" };
    });
  return server;
}
