import { Injectable, signal } from '@angular/core';
import { APP_LOCALES, type AppLocale, DEFAULT_LOCALE } from './i18n.types';
import { MESSAGES } from './i18n.dictionary';

const STORAGE_KEY = 'hermes-buy-locale';

function readInitialLocale(): AppLocale {
  try {
    const s = localStorage.getItem(STORAGE_KEY) as AppLocale | null;
    if (s && APP_LOCALES.includes(s)) return s;
  } catch {
    /* ignore */
  }
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ru')) {
    return 'ru';
  }
  return DEFAULT_LOCALE;
}

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly locale = signal<AppLocale>(readInitialLocale());

  constructor() {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = this.locale() === 'ru' ? 'ru' : 'en';
    }
  }

  /** BCP 47 pour dates (charts, logs). */
  dateLocaleTag(): string {
    return this.locale() === 'ru' ? 'ru-RU' : 'en-US';
  }

  setLocale(next: AppLocale): void {
    if (!APP_LOCALES.includes(next)) return;
    this.locale.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next === 'ru' ? 'ru' : 'en';
    }
  }

  t(key: string, params?: Record<string, string | number>): string {
    void this.locale();
    const loc = this.locale();
    const table = MESSAGES[loc] ?? MESSAGES.en;
    let s = table[key] ?? MESSAGES.en[key] ?? key;
    if (params) {
      for (const [pk, pv] of Object.entries(params)) {
        s = s.split(`{{${pk}}}`).join(String(pv));
      }
    }
    return s;
  }
}
