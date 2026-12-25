/* ============================================================
   MERIDIEL — On-demand loader for compiled/tools.bundle.js
   The import panels and the share studio are only needed after a
   click, so they stay out of the initial download. The bundle's
   content hash is injected at build time (__TOOLS_VERSION__), so a
   changed bundle always gets a new URL under immutable caching.
   ============================================================ */
/* global __TOOLS_VERSION__ */
const TOOLS_URL = "app/compiled/tools.bundle.js?v=" + __TOOLS_VERSION__;

let toolsPromise = null;
let tools = null;

export function peekTools() {
  return tools;
}

export function loadTools(deps) {
  if (tools) return Promise.resolve(tools);
  if (toolsPromise) return toolsPromise;
  toolsPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = new URL(TOOLS_URL, document.baseURI).href;
    script.async = true;
    script.dataset.meridielTools = "true";
    script.onload = () => {
      const factory = window.MeridielTools && window.MeridielTools.create;
      if (!factory) { reject(new Error("tools bundle did not initialize")); return; }
      tools = factory(deps);
      resolve(tools);
    };
    script.onerror = () => reject(new Error("tools bundle failed to load"));
    document.head.appendChild(script);
  }).catch((error) => {
    toolsPromise = null;
    throw error;
  });
  return toolsPromise;
}
