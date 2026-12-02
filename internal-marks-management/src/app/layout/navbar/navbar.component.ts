import { DatePipe } from '@angular/common';
import { Component, inject, input, output } from '@angular/core';
import { GuideService } from '../../core/services/guide.service';
import { LoadingService } from '../../core/services/loading.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [DatePipe],
  template: `
    <header class="topbar">
      @if (loadingService.isLoading()) {
        <div class="topbar-progress" aria-hidden="true"></div>
      }

      <div class="topbar-left">
        <button
          type="button"
          class="btn btn-secondary btn-sm mobile-menu-btn"
          (click)="toggleSidebar.emit()"
          aria-label="Toggle navigation menu"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 12h18M3 6h18M3 18h18" />
          </svg>
        </button>

        <div class="breadcrumb">
          <span class="crumb-root">Workspace</span>
          <span class="crumb-sep">/</span>
          <span class="crumb-current">{{ pageTitle() }}</span>
        </div>
      </div>

      <div class="topbar-right">
        <button
          type="button"
          class="quick-search-trigger"
          (click)="guideService.openCommandPalette()"
          title="Quick Search & Jump (Ctrl+K)"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <span class="qs-text">Quick search...</span>
          <span class="qs-kbd">Ctrl K</span>
        </button>

        <button
          type="button"
          class="guide-toggle-btn"
          [class.active]="guideService.showGuides()"
          (click)="guideService.toggleGuides()"
          title="Show or hide beginner-friendly helpful tips across all pages"
        >
          <span class="guide-q">?</span>
          <span class="hide-sm">{{ guideService.showGuides() ? 'Tips ON' : 'Tips OFF' }}</span>
        </button>

        <div class="info-pill">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
          <span>{{ today | date: 'EEE, dd MMM yyyy' }}</span>
        </div>

        <button
          type="button"
          class="theme-toggle"
          (click)="themeService.toggle()"
          [title]="themeService.theme() === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
        >
          @if (themeService.theme() === 'dark') {
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
            </svg>
            <span class="hide-sm">Dark</span>
          } @else {
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2m-7.07-15.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
            <span class="hide-sm">Light</span>
          }
        </button>

        <div class="avatar-chip" title="E.S. College of Engineering and Technology">
          <img src="Logo.png" alt="ES" class="avatar-logo" />
        </div>
      </div>
    </header>
  `,
  styles: [
    `
      .topbar {
        position: sticky;
        top: 0;
        z-index: 800;
        height: 66px;
        padding: 0 1.75rem;
        background: var(--bg-sidebar);
        backdrop-filter: var(--glass-blur-heavy);
        -webkit-backdrop-filter: var(--glass-blur-heavy);
        border-bottom: 1px solid var(--border-subtle);
        box-shadow: inset 0 -1px 0 rgba(255, 255, 255, 0.06);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
      }

      .topbar-progress {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 2px;
        background: linear-gradient(90deg, transparent, var(--accent-primary), transparent);
        animation: shimmer 1.2s infinite linear;
      }

      @keyframes shimmer {
        0% {
          transform: translateX(-60%);
        }
        100% {
          transform: translateX(60%);
        }
      }

      .topbar-left {
        display: flex;
        align-items: center;
        gap: 0.75rem;
      }

      .mobile-menu-btn {
        display: none;
      }

      .breadcrumb {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.88rem;
      }

      .crumb-root {
        color: var(--text-muted);
      }

      .crumb-sep {
        color: var(--text-muted);
      }

      .crumb-current {
        color: var(--text-primary);
        font-weight: 700;
      }

      .topbar-right {
        display: flex;
        align-items: center;
        gap: 0.6rem;
      }

      .quick-search-trigger {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.42rem 0.75rem;
        border-radius: 10px;
        background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
        color: var(--text-secondary);
        font-size: 0.8rem;
        cursor: pointer;
        transition: border-color 0.15s ease;
      }

      .quick-search-trigger:hover {
        border-color: var(--accent-primary);
        color: var(--text-primary);
      }

      .qs-kbd {
        font-size: 0.69rem;
        font-weight: 700;
        padding: 0.1rem 0.38rem;
        border-radius: 5px;
        background: var(--bg-surface-elevated);
        border: 1px solid var(--border-subtle);
        color: var(--text-muted);
      }

      .guide-toggle-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        padding: 0.4rem 0.75rem;
        border-radius: 999px;
        background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
        color: var(--text-secondary);
        font-size: 0.79rem;
        font-weight: 600;
        cursor: pointer;
      }

      .guide-toggle-btn.active {
        background: var(--accent-primary-soft);
        border-color: var(--border-accent);
        color: var(--accent-primary);
      }

      .guide-q {
        width: 17px;
        height: 17px;
        border-radius: 50%;
        background: currentColor;
        color: var(--bg-canvas);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 0.7rem;
        font-weight: 800;
      }

      .info-pill {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        padding: 0.4rem 0.82rem;
        border-radius: 999px;
        background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
        color: var(--text-secondary);
        font-size: 0.79rem;
        font-weight: 500;
      }

      .theme-toggle {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        padding: 0.4rem 0.82rem;
        border-radius: 999px;
        background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
        color: var(--text-primary);
        font-size: 0.79rem;
        font-weight: 600;
        cursor: pointer;
        transition: border-color 0.15s ease, background 0.15s ease;
      }

      .theme-toggle:hover {
        border-color: var(--accent-primary);
        background: var(--bg-surface-hover);
      }

      .avatar-chip {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: #ffffff;
        padding: 4px;
        border: 1.5px solid var(--border-accent);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: var(--accent-glow);
        overflow: hidden;
      }

      .avatar-logo {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }

      @media (max-width: 1024px) {
        .topbar {
          padding: 0 1rem;
        }

        .mobile-menu-btn {
          display: inline-flex;
        }
      }

      @media (max-width: 820px) {
        .info-pill,
        .qs-text,
        .qs-kbd {
          display: none;
        }
      }

      @media (max-width: 540px) {
        .hide-sm {
          display: none;
        }
      }
    `
  ]
})
export class NavbarComponent {
  readonly themeService = inject(ThemeService);
  readonly loadingService = inject(LoadingService);
  readonly guideService = inject(GuideService);
  readonly pageTitle = input<string>('Dashboard');
  readonly toggleSidebar = output<void>();
  readonly today = new Date();
}
