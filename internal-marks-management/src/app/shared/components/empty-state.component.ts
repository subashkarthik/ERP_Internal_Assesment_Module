import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    @if (loading()) {
      <div class="loading-state">
        <span class="spinner"></span>
        <span>{{ loadingText() }}</span>
      </div>
    } @else {
      <div class="empty-state">
        <div class="empty-state-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M8 10h8M8 14h5" />
          </svg>
        </div>
        <h3 style="font-size: 1rem; margin-bottom: 0.35rem;">{{ title() }}</h3>
        <p style="font-size: 0.85rem; color: var(--text-secondary);">{{ description() }}</p>
      </div>
    }
  `
})
export class EmptyStateComponent {
  readonly loading = input<boolean>(false);
  readonly loadingText = input<string>('Loading...');
  readonly title = input<string>('No records found');
  readonly description = input<string>('Try adjusting your filters or creating a new record.');
}
