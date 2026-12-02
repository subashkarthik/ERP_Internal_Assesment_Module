import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { CommandPaletteComponent } from '../../shared/components/command-palette.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { ToastContainerComponent } from '../../shared/components/toast-container.component';
import { NavbarComponent } from '../navbar/navbar.component';
import { SidebarComponent } from '../sidebar/sidebar.component';

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    SidebarComponent,
    NavbarComponent,
    ToastContainerComponent,
    ConfirmDialogComponent,
    CommandPaletteComponent
  ],
  template: `
    <!-- Ambient Liquid Glass Background with E.S. College Logo Watermark -->
    <div class="ambient-backdrop" aria-hidden="true">
      <div class="ambient-orb orb-cyan"></div>
      <div class="ambient-orb orb-royal"></div>
      <img src="Logo.png" alt="" class="bg-logo-watermark" />
    </div>

    <div class="erp-shell">
      @if (mobileSidebarOpen()) {
        <div class="sidebar-backdrop" (click)="mobileSidebarOpen.set(false)"></div>
      }

      <app-sidebar
        [mobileOpen]="mobileSidebarOpen()"
        (navigate)="mobileSidebarOpen.set(false)"
      />

      <div class="erp-main">
        <app-navbar
          [pageTitle]="currentPageTitle()"
          (toggleSidebar)="mobileSidebarOpen.update(v => !v)"
        />
        <main class="erp-content">
          <router-outlet />
        </main>
      </div>
    </div>

    <app-command-palette />
    <app-toast-container />
    <app-confirm-dialog />
  `,
  styles: [
    `
      .ambient-backdrop {
        position: fixed;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .ambient-orb {
        position: absolute;
        border-radius: 50%;
        filter: blur(90px);
      }

      .orb-cyan {
        width: 480px;
        height: 480px;
        top: -110px;
        left: 16%;
        background: rgba(0, 168, 232, 0.24);
      }

      .orb-royal {
        width: 540px;
        height: 540px;
        bottom: -140px;
        right: 8%;
        background: rgba(34, 48, 122, 0.3);
      }

      .bg-logo-watermark {
        width: min(56vw, 560px);
        max-width: 90vw;
        height: auto;
        object-fit: contain;
        opacity: var(--watermark-opacity);
        filter: var(--watermark-filter);
        user-select: none;
        transform: translateX(80px);
      }

      .erp-shell {
        position: relative;
        z-index: 1;
        display: flex;
        min-height: 100vh;
      }

      @media (max-width: 1024px) {
        .bg-logo-watermark {
          width: min(76vw, 420px);
          transform: none;
        }
      }

      .erp-main {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
      }

      .erp-content {
        flex: 1;
        padding: 1.75rem;
        max-width: 1460px;
        width: 100%;
        margin: 0 auto;
      }

      .sidebar-backdrop {
        display: none;
      }

      @media (max-width: 1024px) {
        .erp-content {
          padding: 1.15rem;
        }

        .sidebar-backdrop {
          display: block;
          position: fixed;
          inset: 0;
          background: var(--backdrop);
          z-index: 850;
        }
      }
    `
  ]
})
export class DashboardLayoutComponent {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly mobileSidebarOpen = signal(false);
  readonly currentPageTitle = signal('Dashboard');

  constructor() {
    this.updateTitle();
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => this.updateTitle());
  }

  private updateTitle(): void {
    let route = this.router.routerState.root as typeof this.router.routerState.root | null;
    while (route?.firstChild) {
      route = route.firstChild;
    }
    const title = route?.snapshot?.data?.['title'];
    this.currentPageTitle.set(title || 'Dashboard');
  }
}
