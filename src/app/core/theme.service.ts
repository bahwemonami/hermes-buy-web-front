import { Injectable, signal, computed } from '@angular/core';

const STORAGE_KEY = 'hermes-buy-theme';

export type ThemeMode = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  /** Dark-first par défaut (plan). */
  readonly mode = signal<ThemeMode>(this.readInitial());

  readonly isDark = computed(() => this.mode() === 'dark');

  constructor() {
    this.applyDom(this.mode());
    if (typeof window !== 'undefined' && window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
        if (!localStorage.getItem(STORAGE_KEY)) {
          this.mode.set(e.matches ? 'light' : 'dark');
          this.applyDom(this.mode());
        }
      });
    }
  }

  private readInitial(): ThemeMode {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
      if (stored === 'light' || stored === 'dark') return stored;
    } catch {
      /* ignore */
    }
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    return 'dark';
  }

  toggle(): void {
    const next: ThemeMode = this.mode() === 'dark' ? 'light' : 'dark';
    this.mode.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
    this.applyDom(next);
  }

  setTheme(mode: ThemeMode): void {
    this.mode.set(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      /* ignore */
    }
    this.applyDom(mode);
  }

  private applyDom(mode: ThemeMode): void {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset['theme'] = mode;
    document.documentElement.style.colorScheme = mode === 'dark' ? 'dark' : 'light';
  }
}
