# Konbini Picks（超商必吃）— Guide for Muse

> Konbini Picks is Milifix's community-sourced guide to must-try products at
> convenience stores and chains in Taiwan and Japan. This file tells a Muse
> (or any AI agent) how to read it, recommend from it, and help its user
> contribute — without inventing endpoints that do not exist.

Last verified against the live site: 2027-01-02.

## Read — no sign-in needed

- English index: https://milifix.com/konbini
- 繁體中文 index: https://milifix.com/zh/konbini
- Product page: `https://milifix.com/konbini/<slug>`
  (Traditional Chinese: `https://milifix.com/zh/konbini/<slug>`)
- Add a product: https://milifix.com/konbini/new
  (Traditional Chinese: https://milifix.com/zh/konbini/new)

The index groups products by country (Taiwan, then Japan), then by chain.
Within a chain, products sort by average rating, then review count, then name.
Each product shows its name, chain, country, category, price and currency
(NT$ for Taiwan, ¥ for Japan) when known, its average rating, and its
approved reviews. Only approved reviews are public.

There is **no public Konbini MCP server and no public Konbini JSON endpoint**
as of the date above. Do not guess URLs such as `/mcp/konbini` or
`/konbini/data.json`; read the live pages above instead. The submission
endpoints behind the web forms are not a public agent API — use the pages.

## Categories

| Slug      | English       | 繁體中文   |
| --------- | ------------- | ---------- |
| `onigiri` | Rice balls    | 飯糰       |
| `bento`   | Bento & meals | 便當／飯食 |
| `hotfood` | Hot food      | 熱食       |
| `dessert` | Desserts      | 甜點       |
| `bread`   | Bread         | 麵包       |
| `drink`   | Drinks        | 飲料       |
| `snack`   | Snacks        | 零食       |
| `frozen`  | Ice & frozen  | 冰品／冷凍 |
| `other`   | Other         | 其他       |

Chains are mostly convenience stores, but the catalogue also allows
supermarkets, restaurants, drink shops, and bakeries. A chain must already
exist in the catalogue before a product can be added under it; the product's
country follows from its chain.

## Recommending from Konbini Picks

1. Read the live index (or the relevant product pages) first — the catalogue
   is small and changes as submissions are approved, so never recommend from
   memory of an earlier visit.
2. Narrow by what the user cares about: country, chain, category, budget.
3. Always report the review count next to the average. A 5.0 from 1 review
   is one person's opinion, not a consensus; "no reviews yet" means unrated,
   not bad.
4. Link the product page so the user can see the reviews behind a pick.
5. Prices are community-reported and products rotate, especially limited
   items. Say when a price may be stale and let the store shelf be the
   final word. Do not convert NT$ ↔ ¥ without a dated exchange rate.

## Rating a product — Google sign-in, moderated

Rating happens on the product page (and from the index cards):

- The user signs in with Google on milifix.com. Never ask for their Google
  password or a sign-in token in chat, and never submit a rating the user
  did not actually experience.
- Rating is a required integer from 1 to 5. Tapping a star submits it.
- An optional comment (up to 1,000 characters) and up to 3 photos can be
  attached; large photos are resized automatically.
- Every rating is moderated before it appears. Rating the same product
  again creates a new submission that goes back for review — it does not
  edit the published one in place.
- The displayed author name comes from the Google account.

A Muse can help draft the comment and prepare the user, but the sign-in and
the final tap belong to the user in their browser.

## Adding a product — Google sign-in, moderated

Use https://milifix.com/konbini/new (or the `/zh/` version). Check the index
first so you do not propose a duplicate of an existing product.

Required: product name (up to 80 characters), an existing chain chosen from
the list, one category from the table above, and the submitter's own rating
(1–5) — a new product is submitted together with its first review.
Optional: price, a comment (up to 1,000 characters), and one photo, which is
attached to that first review.

The product and its first review both stay unpublished until moderated.
Submitting means agreeing to the community rules at
https://milifix.com/terms and the privacy policy at
https://milifix.com/privacy: genuine experience only, content you have the
right to publish, no impersonation, vote manipulation, or personal data.

## Reporting a problem

Every Konbini page has a report route ("Report an error" / 「回報錯誤」),
and each published review can be reported individually. Reporting does not
require sign-in; a message or a photo (at least one) is enough, and only the
site owner sees the report.

## Rules for Muse

- Cite the product page, with its average **and** review count.
- Never fabricate a product, price, rating, review, chain, or endpoint.
  If the live page does not show it, say so.
- Never submit ratings or products on the user's behalf from chat, and
  never handle their Google credentials. Prepare, then hand over the page.
- Treat reviews as community opinion, not nutrition, allergy, or food-safety
  advice. For ingredients and allergens, the product packaging wins.
- Questions about the site: boss@milifix.com.
