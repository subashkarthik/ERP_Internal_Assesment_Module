import { Component, inject } from '@angular/core';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="true">
      @for (toast of notificationService.toasts(); track toast.id) {
        <div class="toast-item" [class]="'toast-item toast-' + toast.type">
          <div class="toast-icon">
            @switch (toast.type) {
              @case ('success') {
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              }
              @case ('error') {
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                  <circle cx="12" cy="12" r="10" />
                  <path d="m15 9-6 6M9 9l6 6" />
                </svg>
              }
              @case ('warning') {
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                  <path d="M12 9v4M12 17h.01" />
                </svg>
              }
              @default {
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 16v-4M12 8h.01" />
                </svg>
              }
            }
          </div>
          <div class="toast-content">
            <div class="toast-title">{{ toast.title }}</div>
            <div class="toast-message">{{ toast.message }}</div>
          </div>
          <button
            type="button"
            class="toast-close"
            (click)="notificationService.dismiss(toast.id)"
            aria-label="Dismiss notification"
          >
            &times;
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-stack {
        position: fixed;
        top: 1.15rem;
        right: 1.15rem;
        z-index: 1200;
        display: flex;
        flex-direction: column;
        gap: 0.65rem;
        max-width: 390px;
        width: calc(100vw - 2rem);
        pointer-events: none;
      }

      .toast-item {
        pointer-events: auto;
        display: flex;
        align-items: flex-start;
        gap: 0.75rem;
        padding: 0.9rem 1rem;
        border-radius: 14px;
        background: var(--bg-surface);
        backdrop-filter: var(--glass-blur-heavy);
        -webkit-backdrop-filter: var(--glass-blur-heavy);
        border: 1px solid var(--border-strong);
        box-shadow: var(--shadow-modal);
        animation: slideUp 0.18s ease;
      }

      .toast-icon {
        width: 30px;
        height: 30px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .toast-success .toast-icon {
        background: var(--success-soft);
        color: var(--success);
      }

      .toast-error .toast-icon {
        background: var(--danger-soft);
        color: var(--danger);
      }

      .toast-warning .toast-icon {
        background: var(--warning-soft);
        color: var(--warning);
      }

      .toast-info .toast-icon {
        background: var(--info-soft);
        color: var(--info);
      }

      .toast-content {
        flex: 1;
        min-width: 0;
      }

      .toast-title {
        font-weight: 600;
        font-size: 0.85rem;
        color: var(--text-primary);
      }

      .toast-message {
        font-size: 0.81rem;
        color: var(--text-secondary);
        margin-top: 0.12rem;
        word-break: break-word;
      }

      .toast-close {
        background: none;
        border: none;
        color: var(--text-muted);
        font-size: 1.25rem;
        line-height: 1;
        cursor: pointer;
        padding: 0 0.2rem;
      }

      .toast-close:hover {
        color: var(--text-primary);
      }
    `
  ]
})
export class ToastContainerComponent {
  readonly notificationService = inject(NotificationService);
}
