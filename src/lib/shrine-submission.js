// @ts-check
// 表單和收件端共用。只保留站上能嵌入的公開貼文網址，移除分享追蹤參數。
export const POST_LIMIT = 1000;
export const CREDIT_LIMIT = 40;
export const PHOTO_LIMIT = 3;
export const PHOTO_DATA_LIMIT = 1_300_000;

/** @param {string} input */
export function postLink(input) {
  if (input.length > 2048) return null;
  try {
    const url = new URL(input);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    const host = url.hostname.replace(/^www\./, '');
    if (/^threads\.(com|net)$/.test(host) && /^\/@[\w.]+\/post\/[\w-]+\/?$/.test(url.pathname))
      return `https://www.${host}${url.pathname}`;
    if (host === 'instagram.com' && /^\/(p|reel)\/[\w-]+\/?$/.test(url.pathname))
      return `https://www.instagram.com${url.pathname}`;
  } catch {
    return null;
  }
  return null;
}

/**
 * @param {{ place: string, credit: string, message: string, link: string, photos: string[] }} entry
 * @param {{ nameZh: string, cityLabel: string, photoProhibited?: boolean }} shrine
 */
export function submissionMail(entry, shrine) {
  // 寄信端與備用 mailto 共用固定分類。署名、留言都不放進主旨。
  const needsPermission = Boolean(entry.photos.length && shrine.photoProhibited);
  const categories = [
    needsPermission && '待確認授權',
    entry.message.trim() && '參拜心得',
    entry.link && (new URL(entry.link).hostname === 'www.instagram.com' ? 'Instagram' : 'Threads'),
    entry.photos.length > 0 && '照片',
  ].filter(Boolean);
  return {
    subject: `神社地圖投稿｜${categories.join('＋')}｜${shrine.cityLabel}・${shrine.nameZh}`,
    text: [
      needsPermission && '此地點有影像使用限制，刊登前請另核對許可。',
      `地點：${shrine.nameZh} https://milifix.com/zh/shrine.map/?place=${entry.place}`,
      `署名：${entry.credit || '匿名'}`,
      `照片：${entry.photos.length} 張`,
      '投稿人已確認有權分享，並同意審核後公開刊登。',
      entry.link && `貼文：${entry.link}`,
      entry.message && `\n投稿內容：\n${entry.message}`,
    ].filter(Boolean).join('\n'),
  };
}
