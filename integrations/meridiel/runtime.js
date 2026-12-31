// Live bindings to the same registry and locale used on the cover. The
// on-demand bundle must not initialise a second atlas or a second translator.
export let UI, ATLAS, t, getLocale, intlLocale, MapStage, localDate, wordmark;
export function bindClub(deps) {
  ({UI, ATLAS, t, getLocale, intlLocale, MapStage, localDate, wordmark} = deps);
}
