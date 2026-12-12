import { createI18n } from 'vue-i18n';
import en from './en';
import ar from './ar';

const LANG_KEY = 'furnova_lang';
const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_KEY) : null;
const initialLocale = saved === 'ar' ? 'ar' : 'en';

export const i18n = createI18n({
  legacy: false,
  locale: initialLocale,
  fallbackLocale: 'en',
  messages: { en, ar },
});

export function applyDocumentDirection(locale) {
  if (typeof document === 'undefined') return;
  const isAr = locale === 'ar';
  document.documentElement.lang = isAr ? 'ar' : 'en';
  document.documentElement.dir = isAr ? 'rtl' : 'ltr';
  document.title = isAr
    ? 'فورنوفا — أثاث عصري وديكور منزلي'
    : 'Furnova — Modern Furniture & Home Decor';
}

export function setLocale(locale) {
  const next = locale === 'ar' ? 'ar' : 'en';
  i18n.global.locale.value = next;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(LANG_KEY, next);
  }
  applyDocumentDirection(next);
}

export function toggleLocale() {
  setLocale(i18n.global.locale.value === 'ar' ? 'en' : 'ar');
}

export function getLocale() {
  return i18n.global.locale.value;
}

/**
 * Picks the Arabic field (e.g. `nameAr`) when Arabic is active,
 * falling back cleanly to the English field (e.g. `name`).
 */
export function localized(obj, field = 'name') {
  if (!obj) return '';
  if (i18n.global.locale.value === 'ar') {
    const arVal = obj[`${field}Ar`];
    if (arVal && String(arVal).trim()) return arVal;
  }
  return obj[field] || '';
}

applyDocumentDirection(initialLocale);

export default i18n;
