// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import rehypeSlug from 'rehype-slug';
import { readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Meridiel's ES-module sources live in public/meridiel/app so the bundler and
// unit tests can read them, but the page loads only compiled/app.bundle.js
// and the two stylesheets. Drop the raw .js/.jsx copies from the published
// output so they don't ship as dead weight.
/** @type {import('astro').AstroIntegration} */
const pruneMeridielSources = {
  name: 'prune-meridiel-sources',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const appDir = fileURLToPath(new URL('meridiel/app/', dir));
      const entries = await readdir(appDir, { withFileTypes: true }).catch(() => []);
      await Promise.all(entries
        .filter((entry) => entry.isFile() && /\.jsx?$/.test(entry.name))
        .map((entry) => rm(appDir + entry.name)));
    },
  },
};

// https://astro.build/config
export default defineConfig({
  site: 'https://milifix.com',

  vite: {
    plugins: [tailwindcss()]
  },

  // 預載入頁內連結，減少頁面切換延遲
  prefetch: true,

  build: {
    // 小於 4KB 的 CSS 自動內聯，減少額外請求
    inlineStylesheets: 'auto',
  },

  // 允許最佳化外部圖片網域（domains 為舊式白名單；remotePatterns 涵蓋
  // UploadThing 的兩個網域，為後續全面轉 astro:assets <Image> 鋪路）
  image: {
    domains: ['images.unsplash.com'],
    remotePatterns: [
      { protocol: 'https', hostname: 'utfs.io' },
      { protocol: 'https', hostname: '*.ufs.sh' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
    ],
  },

  markdown: {
    processor: unified({ rehypePlugins: [rehypeSlug] }),
  },

  // babel 設成函式可避免 @vitejs/plugin-react 在 configResolved 刪除 transform，
  // 進而繞過 Vite 外掛快取與動態刪除 hook 不同步的間歇性錯誤（vitejs/vite#21162）。
  integrations: [
    pruneMeridielSources,
    react({
      babel: () => ({ plugins: [] })
    }),
    sitemap({
      customPages: [
        'https://milifix.com/ekispell/',
        'https://milifix.com/meridiel/',
        'https://milifix.com/traffic-dashboard/',
      ],
      // linktree 為 noindex 頁，不納入 sitemap；/shrine-map/ 只是轉址到
      // /zh/shrine-map/，同樣不納入（繁中正規頁會被收錄）
      filter: (page) => !/\/linktree\/?$/.test(page) && !/milifix\.com\/zh\/shrine-map\/?$/.test(page),
    })
  ]
});
