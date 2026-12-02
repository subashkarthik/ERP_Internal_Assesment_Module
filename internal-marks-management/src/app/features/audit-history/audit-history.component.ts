import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { FacultyService } from '../../core/services/faculty.service';
import { GuideService } from '../../core/services/guide.service';
import { InternalMarkService } from '../../core/services/internal-mark.service';
import { StudentService } from '../../core/services/student.service';
import { PaginationComponent } from '../../shared/components/pagination.component';
import {
  InternalFaculty,
  InternalMark,
  InternalMarkAuditResponse,
  InternalStudent
} from '../../shared/models/erp.models';

interface EnrichedAuditRow extends InternalMarkAuditResponse {
  mark?: InternalMark;
}

@Component({
  selector: 'app-audit-history',
  standalone: true,
  imports: [FormsModule, DatePipe, PaginationComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Internal Marks Audit History</h1>
        <p class="page-subtitle">
          Complete modification trail showing old vs new marks, attendance changes, faculty modifier, reason, and timestamp.
        </p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-secondary" (click)="loadAllAuditHistory()">Refresh</button>
      </div>
    </div>

    @if (guideService.showGuides()) {
      <div class="guide-banner">
        <div class="guide-banner-left">
          <div class="guide-icon">4</div>
          <div>
            <strong>Why Audit History matters:</strong> Every time an existing mark is updated, the backend automatically saves who changed it, the exact before/after values, and the reason — ensuring full academic transparency.
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" (click)="guideService.toggleGuides()">Dismiss</button>
      </div>
    }

    <div class="mini-kpi-grid">
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Total Audit Events</div>
          <div class="mini-kpi-val">{{ auditRows().length }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--accent-primary);"></span>
      </div>
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Score Increases</div>
          <div class="mini-kpi-val">{{ scoreIncreaseCount() }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--success);"></span>
      </div>
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Attendance Edits</div>
          <div class="mini-kpi-val">{{ attendanceChangeCount() }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--warning);"></span>
      </div>
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Unique Modifiers</div>
          <div class="mini-kpi-val">{{ uniqueModifiersCount() }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--info);"></span>
      </div>
    </div>

    <div class="erp-card">
      <div class="filter-bar">
        <div class="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            class="form-control"
            placeholder="Search by reason, student, assessment, or faculty modifier..."
            [ngModel]="searchTerm()"
            (ngModelChange)="onSearchChange($event)"
          />
        </div>

        <select
          class="form-select form-select-inline"
          [ngModel]="markIdFilter()"
          (ngModelChange)="onMarkFilterChange($event)"
        >
          <option value="">All Mark Entries ({{ marks().length }})</option>
          @for (m of marks(); track m.id) {
            <option [value]="m.id">
              Mark #{{ m.id }} · {{ studentName(m.studentId) }} ({{ m.assessment.assessmentName }})
            </option>
          }
        </select>
      </div>

      @if (loading()) {
        <div class="loading-state">
          <span class="spinner"></span>
          <span>Fetching audit logs from backend...</span>
        </div>
      } @else if (filteredRows().length === 0) {
        <div class="empty-state">
          <div class="empty-state-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
              <path d="M12 7v5l4 2" />
            </svg>
          </div>
          <div class="cell-primary">No audit history records found</div>
          <p class="cell-secondary">
            Audit entries are automatically generated whenever an existing internal mark is updated.
          </p>
        </div>
      } @else {
        <div class="table-responsive">
          <table class="erp-table">
            <thead>
              <tr>
                <th>Audit / Mark</th>
                <th>Student &amp; Assessment</th>
                <th>Marks Change</th>
                <th>Attendance</th>
                <th>Modified By</th>
                <th>Modification Reason</th>
                <th>Modified Date</th>
              </tr>
            </thead>
            <tbody>
              @for (row of pagedRows(); track row.id) {
                <tr>
                  <td>
                    <div class="cell-primary">Audit #{{ row.id }}</div>
                    <div class="cell-secondary">Mark #{{ row.internalMarkId }}</div>
                  </td>
                  <td>
                    @if (row.mark; as m) {
                      <div class="cell-primary">{{ studentName(m.studentId) }}</div>
                      <div class="cell-secondary">{{ m.assessment.assessmentName }}</div>
                    } @else {
                      <span class="cell-secondary">Mark #{{ row.internalMarkId }}</span>
                    }
                  </td>
                  <td>
                    <div class="change-pill">
                      <span class="mono-code">{{ row.oldMarks ?? '—' }}</span>
                      <span>&rarr;</span>
                      <span class="mono-code">{{ row.newMarks ?? '—' }}</span>
                      @if (deltaLabel(row.oldMarks, row.newMarks); as delta) {
                        <span
                          class="badge"
                          [class.badge-success]="delta.positive"
                          [class.badge-danger]="!delta.positive"
                        >
                          {{ delta.text }}
                        </span>
                      }
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class.badge-neutral]="row.oldAttendanceStatus === row.newAttendanceStatus"
                      [class.badge-warning]="row.oldAttendanceStatus !== row.newAttendanceStatus"
                    >
                      {{ row.oldAttendanceStatus || '—' }} &rarr; {{ row.newAttendanceStatus || '—' }}
                    </span>
                  </td>
                  <td>
                    <div class="entity-cell">
                      <div class="avatar-badge avatar-audit">{{ initials(facultyName(row.modifiedBy)) }}</div>
                      <div>
                        <div class="cell-primary">{{ facultyName(row.modifiedBy) }}</div>
                        <div class="cell-secondary">ID #{{ row.modifiedBy }}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div class="reason-text">{{ row.reason }}</div>
                    @if (row.oldRemarks || row.newRemarks) {
                      <div class="cell-secondary">
                        Remarks: "{{ row.oldRemarks || '—' }}" &rarr; "{{ row.newRemarks || '—' }}"
                      </div>
                    }
                  </td>
                  <td>{{ row.modifiedAt | date: 'dd MMM yyyy, HH:mm:ss' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <app-pagination
          [totalItems]="filteredRows().length"
          [currentPage]="currentPage()"
          [pageSize]="pageSize()"
          (pageChange)="currentPage.set($event)"
          (pageSizeChange)="pageSize.set($event)"
        />
      }
    </div>
  `,
  styles: [
    `
      .change-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.38rem;
        flex-wrap: wrap;
      }

      .avatar-audit {
        background: var(--info-soft);
        color: var(--info);
      }

      .reason-text {
        font-weight: 500;
        max-width: 280px;
      }
    `
  ]
})
export class AuditHistoryComponent implements OnInit {
  private readonly markService = inject(InternalMarkService);
  private readonly studentService = inject(StudentService);
  private readonly facultyService = inject(FacultyService);
  readonly guideService = inject(GuideService);

  readonly loading = signal(false);
  readonly marks = signal<InternalMark[]>([]);
  readonly students = signal<InternalStudent[]>([]);
  readonly faculties = signal<InternalFaculty[]>([]);
  readonly auditRows = signal<EnrichedAuditRow[]>([]);

  readonly searchTerm = signal('');
  readonly markIdFilter = signal('');
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);

  readonly scoreIncreaseCount = computed(
    () =>
      this.auditRows().filter(
        (r) => r.oldMarks !== null && r.newMarks !== null && r.newMarks > r.oldMarks
      ).length
  );

  readonly attendanceChangeCount = computed(
    () =>
      this.auditRows().filter((r) => r.oldAttendanceStatus !== r.newAttendanceStatus).length
  );

  readonly uniqueModifiersCount = computed(
    () => new Set(this.auditRows().map((r) => r.modifiedBy)).size
  );

  readonly filteredRows = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    const markId = this.markIdFilter();

    return this.auditRows().filter((row) => {
      if (markId && String(row.internalMarkId) !== markId) return false;
      if (q) {
        const student = row.mark ? this.studentName(row.mark.studentId) : '';
        const assess = row.mark ? row.mark.assessment.assessmentName : '';
        const fac = this.facultyName(row.modifiedBy);
        const hay = `${row.reason} ${student} ${assess} ${fac} ${row.oldRemarks ?? ''} ${row.newRemarks ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly pagedRows = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredRows().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
    this.loadAllAuditHistory();
  }

  loadAllAuditHistory(): void {
    this.loading.set(true);
    forkJoin({
      marks: this.markService.getAll(),
      students: this.studentService.getAll(),
      faculties: this.facultyService.getAll()
    }).subscribe({
      next: ({ marks, students, faculties }) => {
        this.marks.set(marks);
        this.students.set(students);
        this.faculties.set(faculties);

        if (marks.length === 0) {
          this.auditRows.set([]);
          this.loading.set(false);
          return;
        }

        const markMap = new Map(marks.map((m) => [m.id, m]));
        forkJoin(
          marks.map((m) =>
            this.markService.getAuditHistory(m.id, true).pipe(catchError(() => of([])))
          )
        ).subscribe({
          next: (lists) => {
            const flat: EnrichedAuditRow[] = lists
              .flat()
              .map((item) => ({
                ...item,
                mark: markMap.get(item.internalMarkId)
              }))
              .sort(
                (a, b) => new Date(b.modifiedAt).getTime() - new Date(a.modifiedAt).getTime()
              );
            this.auditRows.set(flat);
            this.loading.set(false);
          },
          error: () => this.loading.set(false)
        });
      },
      error: () => this.loading.set(false)
    });
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.currentPage.set(1);
  }

  onMarkFilterChange(value: string): void {
    this.markIdFilter.set(value);
    this.currentPage.set(1);
  }

  deltaLabel(oldVal: number | null, newVal: number | null): { text: string; positive: boolean } | null {
    if (oldVal === null || newVal === null || oldVal === newVal) return null;
    const diff = Number((newVal - oldVal).toFixed(2));
    return {
      text: diff > 0 ? `+${diff}` : `${diff}`,
      positive: diff > 0
    };
  }

  studentName(studentId: number): string {
    const s = this.students().find((st) => st.id === studentId);
    return s ? `${s.studentName} (${s.registerNumber})` : `Student #${studentId}`;
  }

  facultyName(facultyId: number): string {
    const f = this.faculties().find((fac) => fac.id === facultyId);
    return f ? `${f.facultyName} (${f.employeeNumber})` : `Faculty #${facultyId}`;
  }

  initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
  }
}
