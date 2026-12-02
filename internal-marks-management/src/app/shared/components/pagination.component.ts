import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (totalItems() > 0) {
      <div class="pagination-bar">
        <div class="pagination-meta">
          Showing <strong>{{ startIndex() }}</strong>–<strong>{{ endIndex() }}</strong> of
          <strong>{{ totalItems() }}</strong> records
        </div>

        <div class="pagination-controls">
          <label class="page-size-wrap">
            <span>Rows:</span>
            <select
              class="form-select page-size-select"
              [ngModel]="pageSize()"
              (ngModelChange)="onPageSizeChange($event)"
            >
              @for (size of pageSizeOptions; track size) {
                <option [ngValue]="size">{{ size }}</option>
              }
            </select>
          </label>

          <div class="page-buttons">
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="currentPage() <= 1"
              (click)="pageChange.emit(currentPage() - 1)"
            >
              Prev
            </button>
            <span class="page-indicator">Page {{ currentPage() }} / {{ totalPages() }}</span>
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="currentPage() >= totalPages()"
              (click)="pageChange.emit(currentPage() + 1)"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .pagination-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.9rem 1.375rem;
        border-top: 1px solid var(--border-subtle);
        flex-wrap: wrap;
      }

      .pagination-meta {
        font-size: 0.82rem;
        color: var(--text-secondary);
      }

      .pagination-controls {
        display: flex;
        align-items: center;
        gap: 1rem;
        flex-wrap: wrap;
      }

      .page-size-wrap {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        font-size: 0.82rem;
        color: var(--text-secondary);
      }

      .page-size-select {
        width: auto;
        padding: 0.3rem 0.6rem;
        font-size: 0.82rem;
      }

      .page-buttons {
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }

      .page-indicator {
        font-size: 0.82rem;
        color: var(--text-secondary);
        padding: 0 0.25rem;
      }
    `
  ]
})
export class PaginationComponent {
  readonly totalItems = input.required<number>();
  readonly currentPage = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  readonly pageSizeOptions = [5, 10, 20, 50];

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalItems() / this.pageSize()))
  );

  readonly startIndex = computed(() =>
    this.totalItems() === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1
  );

  readonly endIndex = computed(() =>
    Math.min(this.totalItems(), this.currentPage() * this.pageSize())
  );

  onPageSizeChange(newSize: number | string): void {
    this.pageSizeChange.emit(Number(newSize));
    this.pageChange.emit(1);
  }
}
