import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class GuideService {
  private readonly storageKey = 'es_erp_beginner_guide';
  readonly showGuides = signal<boolean>(this.loadInitial());
  readonly commandPaletteOpen = signal<boolean>(false);

  toggleGuides(): void {
    this.showGuides.update((v) => {
      const next = !v;
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(this.storageKey, String(next));
      }
      return next;
    });
  }

  openCommandPalette(): void {
    this.commandPaletteOpen.set(true);
  }

  closeCommandPalette(): void {
    this.commandPaletteOpen.set(false);
  }

  private loadInitial(): boolean {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(this.storageKey);
      if (saved === 'false') return false;
    }
    return true;
  }
}
