import { Injectable, effect, signal } from '@angular/core';

export type ErpTheme = 'dark' | 'light';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly storageKey = 'es_erp_theme';
  readonly theme = signal<ErpTheme>(this.loadInitialTheme());

  constructor() {
    effect(() => {
      const current = this.theme();
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', current);
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(this.storageKey, current);
      }
    });
  }

  toggle(): void {
    this.theme.update((t) => (t === 'dark' ? 'light' : 'dark'));
  }

  private loadInitialTheme(): ErpTheme {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(this.storageKey);
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    }
    return 'dark';
  }
}
