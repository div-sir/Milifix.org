// @ts-check
import { CITY_LABELS, shrineBySlug } from '../../src/data/shrines.ts';
import { sanitizeReviewImage } from '../_konbini-image.js';
import {
  CREDIT_LIMIT, PHOTO_DATA_LIMIT, PHOTO_LIMIT, POST_LIMIT, postLink, submissionMail,
} from '../../src/lib/shrine-submission.js';

/** @param {unknown} body */
export async function prepareSubmission(body) {
  if (!body || typeof body !== 'object') return null;
  const { place, message = '', link = '', credit = '', photos = [], consent } = /** @type {Record<string, unknown>} */ (body);
  if (consent !== true || typeof place !== 'string' ||
      typeof credit !== 'string' || credit.length > CREDIT_LIMIT || /[\r\n]/.test(credit) ||
      typeof message !== 'string' || message.length > POST_LIMIT ||
      typeof link !== 'string' || !Array.isArray(photos) || photos.length > PHOTO_LIMIT) return null;
  const shrine = shrineBySlug(place);
  const url = link.trim() ? postLink(link.trim()) : '';
  if (!shrine || url === null || !(url || message.trim() || photos.length)) return null;

  // 逐一驗證及重編碼，移除位置等原始中繼資料。絕不寄出使用者指定的檔名或遠端附件。
  const attachments = [];
  for (const photo of photos) {
    if (typeof photo !== 'string' || photo.length > PHOTO_DATA_LIMIT) return null;
    const image = await sanitizeReviewImage(photo);
    if (!image) return null;
    attachments.push({ filename: `${place}-${attachments.length + 1}.webp`, content: image.buffer.toString('base64') });
  }
  const mail = submissionMail(
    { place, credit: credit.trim(), link: url, message: message.trim(), photos },
    { nameZh: shrine.nameZh, cityLabel: CITY_LABELS[shrine.city], photoProhibited: shrine.photoProhibited },
  );
  return attachments.length ? { ...mail, attachments } : mail;
}
