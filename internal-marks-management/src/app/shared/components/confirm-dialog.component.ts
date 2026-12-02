import { Component, inject } from '@angular/core';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (dialog.state(); as s) {
      <div class="modal-backdrop" (click)="dialog.respond(false)">
        <div class="modal-panel modal-sm" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3 class="modal-title">{{ s.title }}</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="dialog.respond(false)">
              &times;
            </button>
          </div>
          <div class="modal-body">
            <p class="confirm-message">{{ s.message }}</p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="dialog.respond(false)">
              {{ s.cancelText || 'Cancel' }}
            </button>
            <button
              type="button"
              class="btn"
              [class.btn-danger-solid]="s.variant === 'danger'"
              [class.btn-warning]="s.variant === 'warning'"
              [class.btn-primary]="s.variant === 'primary' || !s.variant"
              (click)="dialog.respond(true)"
            >
              {{ s.confirmText || 'Confirm' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .confirm-message {
        color: var(--text-secondary);
        font-size: 0.92rem;
        line-height: 1.55;
      }
    `
  ]
})
export class ConfirmDialogComponent {
  readonly dialog = inject(ConfirmDialogService);
}
