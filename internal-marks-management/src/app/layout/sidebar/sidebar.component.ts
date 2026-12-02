import { Component, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ApiConfigService } from '../../core/services/api-config.service';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  step?: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <aside class="sidebar" [class.open]="mobileOpen()">
      <div class="sidebar-brand">
        <div class="brand-logo">
          <img src="Logo.png" alt="E.S. College Logo" class="brand-logo-img" />
        </div>
        <div>
          <div class="brand-name">E.S. COLLEGE</div>
          <div class="brand-sub">ENGG. &amp; TECH. ERP</div>
        </div>
      </div>

      <div class="sidebar-section-label">WORKSPACE &amp; DIRECTORY</div>
      <nav class="sidebar-nav">
        @for (item of workspaceItems; track item.route) {
          <a
            [routerLink]="item.route"
            routerLinkActive="active"
            class="nav-item"
            (click)="navigate.emit()"
          >
            <span class="nav-icon">
              @switch (item.icon) {
                @case ('dashboard') {
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>
                }
                @case ('students') {
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                }
                @case ('faculty') {
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
                }
                @case ('subjects') {
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
                }
              }
            </span>
            <span class="nav-label">{{ item.label }}</span>
          </a>
        }
      </nav>

      <div class="sidebar-section-label">EXAMINATION WORKFLOW</div>
      <nav class="sidebar-nav">
        @for (item of examItems; track item.route) {
          <a
            [routerLink]="item.route"
            routerLinkActive="active"
            class="nav-item"
            (click)="navigate.emit()"
          >
            <span class="nav-icon">
              @switch (item.icon) {
                @case ('assignments') {
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3"/><path d="m15 9 6-6"/></svg>
                }
                @case ('assessments') {
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                }
                @case ('marks') {
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
                }
                @case ('audit') {
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>
                }
              }
            </span>
            <span class="nav-label">{{ item.label }}</span>
            @if (item.step) {
              <span class="nav-step">{{ item.step }}</span>
            }
          </a>
        }
      </nav>

      <div class="sidebar-footer">
        <div class="help-card">
          <div class="help-card-title">Quick Flow Guide</div>
          <div class="help-card-desc">
            Add Subjects &rarr; Assign Faculty &rarr; Create Assessment &rarr; Enter Marks &rarr; Lock.
          </div>
          <a routerLink="/internal-marks" class="help-card-link" (click)="navigate.emit()">
            Open Marks Workflow &rarr;
          </a>
        </div>

        <div class="status-card">
          <div class="status-card-header">
            <span class="status-dot"></span>
            <span>Spring Boot Connected</span>
          </div>
          <div class="status-url">{{ apiConfig.displayUrl }}</div>
        </div>
      </div>
    </aside>
  `,
  styles: [
    `
      .sidebar {
        width: 262px;
        height: 100vh;
        position: sticky;
        top: 0;
        background: var(--bg-sidebar);
        backdrop-filter: var(--glass-blur-heavy);
        -webkit-backdrop-filter: var(--glass-blur-heavy);
        border-right: 1px solid var(--border-subtle);
        box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.06);
        display: flex;
        flex-direction: column;
        padding: 1.25rem 0.9rem;
        flex-shrink: 0;
        z-index: 900;
        overflow-y: auto;
      }

      .sidebar-brand {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.25rem 0.6rem 1.3rem;
      }

      .brand-logo {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: #ffffff;
        padding: 4px;
        border: 1px solid var(--border-accent);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: var(--accent-glow);
        flex-shrink: 0;
      }

      .brand-logo-img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }

      .brand-name {
        font-family: 'Exo 2', 'Plus Jakarta Sans', sans-serif;
        font-weight: 800;
        font-size: 1.04rem;
        letter-spacing: 0.03em;
        color: var(--text-primary);
      }

      .brand-sub {
        font-size: 0.66rem;
        font-weight: 700;
        letter-spacing: 0.09em;
        color: var(--text-muted);
      }

      .sidebar-section-label {
        font-size: 0.67rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        color: var(--text-muted);
        padding: 0.8rem 0.75rem 0.45rem;
      }

      .sidebar-nav {
        display: flex;
        flex-direction: column;
        gap: 0.22rem;
      }

      .nav-item {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.64rem 0.85rem;
        border-radius: 11px;
        color: var(--text-secondary);
        font-weight: 500;
        font-size: 0.875rem;
        transition: all 0.15s ease;
        position: relative;
      }

      .nav-item:hover {
        background: var(--bg-surface-hover);
        color: var(--text-primary);
      }

      .nav-item.active {
        background: linear-gradient(
          90deg,
          var(--accent-primary-soft) 0%,
          color-mix(in srgb, var(--accent-primary) 4%, transparent) 100%
        );
        color: var(--text-primary);
        font-weight: 600;
      }

      .nav-item.active::before {
        content: '';
        position: absolute;
        left: 0;
        top: 22%;
        bottom: 22%;
        width: 3px;
        border-radius: 0 4px 4px 0;
        background: var(--accent-primary);
      }

      .nav-item.active .nav-icon {
        color: var(--accent-primary);
      }

      .nav-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 18px;
        height: 18px;
        color: var(--text-muted);
      }

      .nav-label {
        flex: 1;
      }

      .nav-step {
        font-size: 0.68rem;
        font-weight: 700;
        padding: 0.1rem 0.42rem;
        border-radius: 999px;
        background: var(--bg-surface-elevated);
        color: var(--text-muted);
        border: 1px solid var(--border-subtle);
      }

      .nav-item.active .nav-step {
        background: var(--accent-primary);
        color: #ffffff;
        border-color: transparent;
      }

      .sidebar-footer {
        margin-top: auto;
        padding-top: 1.1rem;
        display: flex;
        flex-direction: column;
        gap: 0.65rem;
      }

      .help-card {
        padding: 0.85rem;
        border-radius: 12px;
        background: linear-gradient(
          135deg,
          var(--accent-primary-soft),
          color-mix(in srgb, var(--violet) 8%, transparent)
        );
        border: 1px solid var(--border-accent);
      }

      .help-card-title {
        font-size: 0.78rem;
        font-weight: 700;
        color: var(--text-primary);
      }

      .help-card-desc {
        font-size: 0.74rem;
        color: var(--text-secondary);
        margin-top: 0.25rem;
        line-height: 1.45;
      }

      .help-card-link {
        display: inline-block;
        margin-top: 0.45rem;
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--accent-primary);
      }

      .status-card {
        padding: 0.78rem 0.85rem;
        border-radius: 12px;
        background: var(--bg-surface-elevated);
        border: 1px solid var(--border-subtle);
      }

      .status-card-header {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        font-size: 0.77rem;
        font-weight: 600;
        color: var(--text-primary);
      }

      .status-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--success);
        box-shadow: 0 0 0 3px var(--success-soft);
      }

      .status-url {
        font-size: 0.74rem;
        color: var(--text-muted);
        margin-top: 0.22rem;
        font-family: ui-monospace, monospace;
      }

      @media (max-width: 1024px) {
        .sidebar {
          position: fixed;
          left: 0;
          top: 0;
          transform: translateX(-100%);
          transition: transform 0.22s ease;
        }

        .sidebar.open {
          transform: translateX(0);
          box-shadow: var(--shadow-modal);
        }
      }
    `
  ]
})
export class SidebarComponent {
  readonly apiConfig = inject(ApiConfigService);
  readonly mobileOpen = input<boolean>(false);
  readonly navigate = output<void>();

  readonly workspaceItems: NavItem[] = [
    { label: 'Dashboard', route: '/dashboard', icon: 'dashboard' },
    { label: 'Students', route: '/students', icon: 'students' },
    { label: 'Faculty', route: '/faculty', icon: 'faculty' },
    { label: 'Subjects', route: '/subjects', icon: 'subjects' }
  ];

  readonly examItems: NavItem[] = [
    { label: 'Assignments', route: '/assignments', icon: 'assignments', step: '1' },
    { label: 'Assessments', route: '/assessments', icon: 'assessments', step: '2' },
    { label: 'Internal Marks', route: '/internal-marks', icon: 'marks', step: '3' },
    { label: 'Audit History', route: '/audit-history', icon: 'audit', step: '4' }
  ];
}
