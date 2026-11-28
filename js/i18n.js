/* ==========================================================================
   i18n Loader — Hydrates all text from i18n/km.json or i18n/en.json
   No localStorage dependency; defaults to Khmer ('km') or ?lang=en.
   ========================================================================== */

(function () {
  const SUPPORTED = ['km', 'en'];
  const cache = {};
  let currentLang = 'km';
  let currentDict = null;

  function resolvePath(obj, path) {
    return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj);
  }

  async function fetchDictionary(lang) {
    if (cache[lang]) return cache[lang];
    const res = await fetch(`i18n/${lang}.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`Unable to load i18n/${lang}.json`);
    const data = await res.json();
    cache[lang] = data;
    return data;
  }

  function applyStaticBindings(dict) {
    document.documentElement.lang = dict.lang;
    if (dict.meta && dict.meta.title) {
      document.title = dict.meta.title;
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc && dict.meta.description) {
        metaDesc.setAttribute('content', dict.meta.description);
      }
    }

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const val = resolvePath(dict, el.dataset.i18n);
      if (typeof val === 'string') el.textContent = val;
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const val = resolvePath(dict, el.dataset.i18nPlaceholder);
      if (typeof val === 'string') el.setAttribute('placeholder', val);
    });

    document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
      const val = resolvePath(dict, el.dataset.i18nAlt);
      if (typeof val === 'string') el.setAttribute('alt', val);
    });

    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const val = resolvePath(dict, el.dataset.i18nAria);
      if (typeof val === 'string') el.setAttribute('aria-label', val);
    });

    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const val = resolvePath(dict, el.dataset.i18nTitle);
      if (typeof val === 'string') el.setAttribute('title', val);
    });
  }

  async function setLanguage(lang) {
    const safeLang = SUPPORTED.includes(lang) ? lang : 'km';
    currentLang = safeLang;
    currentDict = await fetchDictionary(safeLang);
    applyStaticBindings(currentDict);
    document.documentElement.classList.add('i18n-ready');
    document.dispatchEvent(new CustomEvent('wedding:langchange', { detail: { lang: safeLang, dict: currentDict } }));
    return currentDict;
  }

  function getInitialLanguage() {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get('lang');
    return SUPPORTED.includes(paramLang) ? paramLang : 'km';
  }

  window.WeddingI18n = {
    init: () => setLanguage(getInitialLanguage()),
    toggle: () => setLanguage(currentLang === 'km' ? 'en' : 'km'),
    getLang: () => currentLang,
    getDict: () => currentDict,
  };
})();
