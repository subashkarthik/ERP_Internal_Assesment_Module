import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { extractApiErrorMessage } from '../../core/interceptors/http-error.interceptor';
import { AssessmentService } from '../../core/services/assessment.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { GuideService } from '../../core/services/guide.service';
import { NotificationService } from '../../core/services/notification.service';
import { SubjectService } from '../../core/services/subject.service';
import { PaginationComponent } from '../../shared/components/pagination.component';
import {
  ACADEMIC_YEAR_OPTIONS,
  ASSESSMENT_TYPES,
  CreateAssessmentRequest,
  InternalAssessment,
  InternalSubject,
  SEMESTER_OPTIONS
} from '../../shared/models/erp.models';

@Component({
  selector: 'app-assessments',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, DatePipe, RouterLink, PaginationComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Internal Assessments</h1>
        <p class="page-subtitle">
          Create, edit, submit, lock, and unlock assessments across academic years, semesters, and subjects.
        </p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-secondary" (click)="openBulkModal()">Bulk Create</button>
        <button type="button" class="btn btn-primary" (click)="openCreateModal()">+ Create Assessment</button>
      </div>
    </div>

    @if (guideService.showGuides()) {
      <div class="guide-banner">
        <div class="guide-banner-left">
          <div class="guide-icon">2</div>
          <div>
            <strong>Assessment Lifecycle:</strong> New exams start as <strong>DRAFT</strong> (marks editable) &rarr; <strong>SUBMITTED</strong> (requires at least 1 mark entry) &rarr; <strong>LOCKED</strong> (finalized &amp; read-only). Click <em>Marks</em> to enter student scores.
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" (click)="guideService.toggleGuides()">Dismiss</button>
      </div>
    }

    <div class="mini-kpi-grid">
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Total Assessments</div>
          <div class="mini-kpi-val">{{ assessments().length }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--accent-primary);"></span>
      </div>
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Draft (Open)</div>
          <div class="mini-kpi-val">{{ draftCount() }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--warning);"></span>
      </div>
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Submitted</div>
          <div class="mini-kpi-val">{{ submittedCount() }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--info);"></span>
      </div>
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Locked (Final)</div>
          <div class="mini-kpi-val">{{ lockedCount() }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--success);"></span>
      </div>
    </div>

    <div class="erp-card">
      <div class="filter-bar">
        <div class="pill-tabs">
          <button
            type="button"
            class="pill-tab"
            [class.active]="statusFilter() === ''"
            (click)="onFilterChange('status', '')"
          >
            All <span class="pill-tab-count">{{ assessments().length }}</span>
          </button>
          <button
            type="button"
            class="pill-tab"
            [class.active]="statusFilter() === 'DRAFT'"
            (click)="onFilterChange('status', 'DRAFT')"
          >
            DRAFT <span class="pill-tab-count">{{ draftCount() }}</span>
          </button>
          <button
            type="button"
            class="pill-tab"
            [class.active]="statusFilter() === 'SUBMITTED'"
            (click)="onFilterChange('status', 'SUBMITTED')"
          >
            SUBMITTED <span class="pill-tab-count">{{ submittedCount() }}</span>
          </button>
          <button
            type="button"
            class="pill-tab"
            [class.active]="statusFilter() === 'LOCKED'"
            (click)="onFilterChange('status', 'LOCKED')"
          >
            LOCKED <span class="pill-tab-count">{{ lockedCount() }}</span>
          </button>
        </div>

        <div class="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            class="form-control"
            placeholder="Search by assessment name, type, or subject..."
            [ngModel]="searchTerm()"
            (ngModelChange)="onSearchChange($event)"
          />
        </div>

        <select
          class="form-select form-select-inline"
          [ngModel]="semesterFilter()"
          (ngModelChange)="onFilterChange('sem', $event)"
        >
          <option value="">All Semesters</option>
          @for (sem of semesterOptions; track sem) {
            <option [value]="sem">Semester {{ sem }}</option>
          }
        </select>

        <button type="button" class="btn btn-secondary btn-sm" (click)="loadData()">Refresh</button>
      </div>

      @if (loading()) {
        <div class="loading-state">
          <span class="spinner"></span>
          <span>Loading assessments...</span>
        </div>
      } @else if (filteredAssessments().length === 0) {
        <div class="empty-state">
          <div class="empty-state-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
          </div>
          <div class="cell-primary">No assessments found</div>
          <p class="cell-secondary">Create an assessment to begin entering internal marks.</p>
        </div>
      } @else {
        <div class="table-responsive">
          <table class="erp-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Assessment</th>
                <th>Subject</th>
                <th>AY / Sem</th>
                <th>Max Marks</th>
                <th>Date</th>
                <th>Status</th>
                <th style="text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (item of pagedAssessments(); track item.id) {
                <tr>
                  <td>#{{ item.id }}</td>
                  <td>
                    <div class="cell-primary">{{ item.assessmentName }}</div>
                    <div class="cell-secondary">{{ item.assessmentType }}</div>
                  </td>
                  <td>{{ subjectLabel(item.subjectId) }}</td>
                  <td>{{ yearLabel(item.academicYearId) }} &middot; Sem {{ item.semesterId }}</td>
                  <td><strong>{{ item.maxMarks }}</strong></td>
                  <td>{{ item.assessmentDate ? (item.assessmentDate | date: 'dd MMM yyyy') : '—' }}</td>
                  <td>
                    <span
                      class="badge"
                      [class.badge-warning]="item.status === 'DRAFT'"
                      [class.badge-info]="item.status === 'SUBMITTED'"
                      [class.badge-success]="item.status === 'LOCKED'"
                    >
                      <span class="badge-dot"></span>
                      {{ item.status }}
                    </span>
                  </td>
                  <td>
                    <div class="row-actions">
                      <a
                        class="btn btn-primary btn-sm"
                        [routerLink]="['/internal-marks']"
                        [queryParams]="{ assessmentId: item.id }"
                      >
                        Marks
                      </a>
                      <button type="button" class="btn btn-secondary btn-sm" (click)="viewAssessment(item.id)">
                        Details
                      </button>
                      @if (item.status === 'DRAFT') {
                        <button type="button" class="btn btn-secondary btn-sm" (click)="openEditModal(item)">
                          Edit
                        </button>
                        <button type="button" class="btn btn-success btn-sm" (click)="submitAssessment(item)">
                          Submit
                        </button>
                      }
                      @if (item.status === 'SUBMITTED') {
                        <button type="button" class="btn btn-warning btn-sm" (click)="lockAssessment(item)">
                          Lock
                        </button>
                      }
                      @if (item.status === 'LOCKED') {
                        <button type="button" class="btn btn-danger btn-sm" (click)="unlockAssessment(item)">
                          Unlock
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <app-pagination
          [totalItems]="filteredAssessments().length"
          [currentPage]="currentPage()"
          [pageSize]="pageSize()"
          (pageChange)="currentPage.set($event)"
          (pageSizeChange)="pageSize.set($event)"
        />
      }
    </div>

    <!-- Create / Edit Assessment Modal -->
    @if (formModalOpen()) {
      <div class="modal-backdrop" (click)="formModalOpen.set(false)">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3 class="modal-title">{{ editingId() ? 'Update DRAFT Assessment' : 'Create Assessment' }}</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="formModalOpen.set(false)">
              &times;
            </button>
          </div>
          <form [formGroup]="assessmentForm" (ngSubmit)="submitForm()">
            <div class="modal-body">
              @if (formError()) {
                <div class="alert-banner alert-danger">{{ formError() }}</div>
              }

              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Assessment Name <span class="required">*</span></label>
                  <input
                    type="text"
                    class="form-control"
                    formControlName="assessmentName"
                    placeholder="e.g. Internal Assessment 1"
                    [class.is-invalid]="isInvalid('assessmentName')"
                  />
                  @if (isInvalid('assessmentName')) {
                    <span class="field-error">Assessment name is required (max 100 chars).</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label">Assessment Type <span class="required">*</span></label>
                  <select class="form-select" formControlName="assessmentType">
                    @for (t of assessmentTypes; track t) {
                      <option [value]="t">{{ t }}</option>
                    }
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Academic Year <span class="required">*</span></label>
                  <select class="form-select" formControlName="academicYearId">
                    @for (ay of academicYearOptions; track ay.id) {
                      <option [ngValue]="ay.id">{{ ay.label }} (ID: {{ ay.id }})</option>
                    }
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Semester <span class="required">*</span></label>
                  <select class="form-select" formControlName="semesterId">
                    @for (sem of semesterOptions; track sem) {
                      <option [ngValue]="sem">Semester {{ sem }}</option>
                    }
                  </select>
                </div>

                <div class="form-group full-width">
                  <label class="form-label">Subject <span class="required">*</span></label>
                  <select
                    class="form-select"
                    formControlName="subjectId"
                    [class.is-invalid]="isInvalid('subjectId')"
                  >
                    <option [ngValue]="null">-- Select Subject --</option>
                    @for (s of subjects(); track s.id) {
                      <option [ngValue]="s.id">
                        {{ s.subjectCode }} - {{ s.subjectName }} (Sem {{ s.semester }}{{ s.active ? '' : ' · Inactive' }})
                      </option>
                    }
                  </select>
                  @if (isInvalid('subjectId')) {
                    <span class="field-error">Subject is required.</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label">Maximum Marks <span class="required">*</span></label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    class="form-control"
                    formControlName="maxMarks"
                    [class.is-invalid]="isInvalid('maxMarks')"
                  />
                  @if (isInvalid('maxMarks')) {
                    <span class="field-error">Max marks must be greater than 0.</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label">Assessment Date</label>
                  <input type="date" class="form-control" formControlName="assessmentDate" />
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="formModalOpen.set(false)">
                Cancel
              </button>
              <button type="submit" class="btn btn-primary" [disabled]="submitting()">
                @if (submitting()) {
                  <span class="spinner"></span>
                }
                {{ editingId() ? 'Save Assessment' : 'Create Assessment' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Bulk Create Modal -->
    @if (bulkModalOpen()) {
      <div class="modal-backdrop" (click)="bulkModalOpen.set(false)">
        <div class="modal-panel modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3 class="modal-title">Bulk Create Assessments</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="bulkModalOpen.set(false)">
              &times;
            </button>
          </div>
          <form [formGroup]="bulkForm" (ngSubmit)="submitBulk()">
            <div class="modal-body">
              @if (bulkError()) {
                <div class="alert-banner alert-danger">{{ bulkError() }}</div>
              }
              <div class="bulk-toolbar">
                <span class="field-hint">Add multiple assessments and submit together.</span>
                <button type="button" class="btn btn-secondary btn-sm" (click)="addBulkRow()">+ Add Row</button>
              </div>
              <div formArrayName="rows" class="bulk-rows">
                @for (row of bulkRows.controls; track $index) {
                  <div [formGroupName]="$index" class="bulk-row-card">
                    <div class="bulk-row-grid">
                      <input class="form-control" formControlName="assessmentName" placeholder="Assessment Name *" />
                      <select class="form-select" formControlName="assessmentType">
                        @for (t of assessmentTypes; track t) {
                          <option [value]="t">{{ t }}</option>
                        }
                      </select>
                      <select class="form-select" formControlName="academicYearId">
                        @for (ay of academicYearOptions; track ay.id) {
                          <option [ngValue]="ay.id">{{ ay.label }}</option>
                        }
                      </select>
                      <select class="form-select" formControlName="semesterId">
                        @for (sem of semesterOptions; track sem) {
                          <option [ngValue]="sem">Sem {{ sem }}</option>
                        }
                      </select>
                      <select class="form-select" formControlName="subjectId">
                        <option [ngValue]="null">Subject *</option>
                        @for (s of subjects(); track s.id) {
                          <option [ngValue]="s.id">{{ s.subjectCode }} - {{ s.subjectName }}</option>
                        }
                      </select>
                      <input type="number" step="0.01" class="form-control" formControlName="maxMarks" placeholder="Max Marks *" />
                      <input type="date" class="form-control" formControlName="assessmentDate" />
                    </div>
                    @if (bulkRows.length > 1) {
                      <button type="button" class="btn btn-danger btn-sm" (click)="removeBulkRow($index)">
                        Remove
                      </button>
                    }
                  </div>
                }
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="bulkModalOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="submitting()">
                @if (submitting()) {
                  <span class="spinner"></span>
                }
                Create {{ bulkRows.length }} Assessment(s)
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Slide-Over Detail Drawer -->
    @if (selectedAssessment(); as a) {
      <div class="drawer-backdrop" (click)="selectedAssessment.set(null)">
        <div class="drawer-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">{{ a.assessmentName }}</h3>
              <div class="cell-secondary">{{ a.assessmentType }} &middot; #{{ a.id }}</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" (click)="selectedAssessment.set(null)">
              &times;
            </button>
          </div>
          <div class="drawer-body">
            <div class="lifecycle-box">
              <div class="lc-step" [class.done]="true">1. DRAFT</div>
              <div class="lc-arrow">&rarr;</div>
              <div class="lc-step" [class.done]="a.status === 'SUBMITTED' || a.status === 'LOCKED'">2. SUBMITTED</div>
              <div class="lc-arrow">&rarr;</div>
              <div class="lc-step" [class.done]="a.status === 'LOCKED'">3. LOCKED</div>
            </div>

            <div class="detail-grid" style="margin-top: 1rem;">
              <div class="detail-item">
                <div class="detail-label">Current Status</div>
                <div class="detail-value">
                  <span
                    class="badge"
                    [class.badge-warning]="a.status === 'DRAFT'"
                    [class.badge-info]="a.status === 'SUBMITTED'"
                    [class.badge-success]="a.status === 'LOCKED'"
                  >
                    <span class="badge-dot"></span>
                    {{ a.status }}
                  </span>
                </div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Maximum Marks</div>
                <div class="detail-value">{{ a.maxMarks }}</div>
              </div>
              <div class="detail-item full-span">
                <div class="detail-label">Subject</div>
                <div class="detail-value">{{ subjectLabel(a.subjectId) }}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Academic Year / Sem</div>
                <div class="detail-value">{{ yearLabel(a.academicYearId) }} &middot; Sem {{ a.semesterId }}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Assessment Date</div>
                <div class="detail-value">{{ a.assessmentDate ? (a.assessmentDate | date: 'mediumDate') : '—' }}</div>
              </div>
              <div class="detail-item full-span">
                <div class="detail-label">Submitted At</div>
                <div class="detail-value">{{ a.submittedAt ? (a.submittedAt | date: 'medium') : 'Not submitted yet' }}</div>
              </div>
              <div class="detail-item full-span">
                <div class="detail-label">Locked At</div>
                <div class="detail-value">{{ a.lockedAt ? (a.lockedAt | date: 'medium') : 'Not locked yet' }}</div>
              </div>
              <div class="detail-item full-span">
                <div class="detail-label">Created At</div>
                <div class="detail-value">{{ a.createdAt | date: 'medium' }}</div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <a
              class="btn btn-primary"
              [routerLink]="['/internal-marks']"
              [queryParams]="{ assessmentId: a.id }"
              (click)="selectedAssessment.set(null)"
            >
              Open Marks Sheet
            </a>
            <button type="button" class="btn btn-secondary" (click)="selectedAssessment.set(null)">Close</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .lifecycle-box {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.45rem;
        padding: 0.8rem 0.95rem;
        border-radius: 12px;
        background: var(--bg-surface-elevated);
        border: 1px solid var(--border-subtle);
      }

      .lc-step {
        font-size: 0.74rem;
        font-weight: 700;
        padding: 0.3rem 0.55rem;
        border-radius: 8px;
        color: var(--text-muted);
        background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
      }

      .lc-step.done {
        background: var(--accent-primary-soft);
        border-color: var(--border-accent);
        color: var(--accent-primary);
      }

      .lc-arrow {
        color: var(--text-muted);
      }

      .bulk-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        margin-bottom: 1rem;
        flex-wrap: wrap;
      }

      .bulk-rows {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }

      .bulk-row-card {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        padding: 0.75rem;
        border-radius: 10px;
        background: var(--bg-surface-elevated);
        border: 1px solid var(--border-subtle);
      }

      .bulk-row-grid {
        flex: 1;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));
        gap: 0.5rem;
      }

      .full-span {
        grid-column: 1 / -1;
      }
    `
  ]
})
export class AssessmentsComponent implements OnInit {
  private readonly assessmentService = inject(AssessmentService);
  private readonly subjectService = inject(SubjectService);
  private readonly fb = inject(FormBuilder);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmDialogService);
  readonly guideService = inject(GuideService);

  readonly academicYearOptions = ACADEMIC_YEAR_OPTIONS;
  readonly semesterOptions = SEMESTER_OPTIONS;
  readonly assessmentTypes = ASSESSMENT_TYPES;

  readonly assessments = signal<InternalAssessment[]>([]);
  readonly subjects = signal<InternalSubject[]>([]);
  readonly loading = signal(false);
  readonly submitting = signal(false);

  readonly searchTerm = signal('');
  readonly semesterFilter = signal('');
  readonly statusFilter = signal('');
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);

  readonly formModalOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly formError = signal<string | null>(null);

  readonly bulkModalOpen = signal(false);
  readonly bulkError = signal<string | null>(null);

  readonly selectedAssessment = signal<InternalAssessment | null>(null);

  readonly draftCount = computed(
    () => this.assessments().filter((a) => a.status === 'DRAFT').length
  );
  readonly submittedCount = computed(
    () => this.assessments().filter((a) => a.status === 'SUBMITTED').length
  );
  readonly lockedCount = computed(
    () => this.assessments().filter((a) => a.status === 'LOCKED').length
  );

  readonly filteredAssessments = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    const sem = this.semesterFilter();
    const status = this.statusFilter();

    return this.assessments().filter((a) => {
      if (sem && String(a.semesterId) !== sem) return false;
      if (status && a.status !== status) return false;
      if (q) {
        const hay = `${a.assessmentName} ${a.assessmentType} ${this.subjectLabel(a.subjectId)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly pagedAssessments = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredAssessments().slice(start, start + this.pageSize());
  });

  readonly assessmentForm = this.fb.group({
    assessmentName: ['', [Validators.required, Validators.maxLength(100)]],
    assessmentType: ['INTERNAL', [Validators.required, Validators.maxLength(50)]],
    academicYearId: [1, [Validators.required]],
    semesterId: [1, [Validators.required]],
    subjectId: [null as number | null, [Validators.required]],
    maxMarks: [50, [Validators.required, Validators.min(0.01)]],
    assessmentDate: ['']
  });

  readonly bulkForm = this.fb.group({
    rows: this.fb.array([this.createBulkRowGroup()])
  });

  get bulkRows(): FormArray {
    return this.bulkForm.get('rows') as FormArray;
  }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    forkJoin({
      assessments: this.assessmentService.getAll(),
      subjects: this.subjectService.getAll()
    }).subscribe({
      next: (res) => {
        this.assessments.set(res.assessments);
        this.subjects.set(res.subjects);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.currentPage.set(1);
  }

  onFilterChange(kind: 'sem' | 'status', value: string): void {
    if (kind === 'sem') this.semesterFilter.set(value);
    if (kind === 'status') this.statusFilter.set(value);
    this.currentPage.set(1);
  }

  subjectLabel(subjectId: number): string {
    const subj = this.subjects().find((s) => s.id === subjectId);
    return subj ? `${subj.subjectCode} - ${subj.subjectName}` : `Subject #${subjectId}`;
  }

  yearLabel(academicYearId: number): string {
    return (
      this.academicYearOptions.find((y) => y.id === academicYearId)?.label ||
      `AY #${academicYearId}`
    );
  }

  openCreateModal(): void {
    this.editingId.set(null);
    this.formError.set(null);
    this.assessmentForm.reset({
      assessmentName: '',
      assessmentType: 'INTERNAL',
      academicYearId: 1,
      semesterId: 1,
      subjectId: null,
      maxMarks: 50,
      assessmentDate: ''
    });
    this.formModalOpen.set(true);
  }

  openEditModal(item: InternalAssessment): void {
    if (item.status !== 'DRAFT') {
      this.notify.warning('Only DRAFT assessments can be updated.');
      return;
    }
    this.editingId.set(item.id);
    this.formError.set(null);
    this.assessmentForm.reset({
      assessmentName: item.assessmentName,
      assessmentType: item.assessmentType,
      academicYearId: item.academicYearId,
      semesterId: item.semesterId,
      subjectId: item.subjectId,
      maxMarks: item.maxMarks,
      assessmentDate: item.assessmentDate ?? ''
    });
    this.formModalOpen.set(true);
  }

  isInvalid(controlName: string): boolean {
    const ctrl = this.assessmentForm.get(controlName);
    return Boolean(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  submitForm(): void {
    if (this.assessmentForm.invalid) {
      this.assessmentForm.markAllAsTouched();
      return;
    }

    const v = this.assessmentForm.getRawValue();
    const payload: CreateAssessmentRequest = {
      assessmentName: String(v.assessmentName).trim(),
      assessmentType: String(v.assessmentType).trim(),
      academicYearId: Number(v.academicYearId),
      semesterId: Number(v.semesterId),
      subjectId: Number(v.subjectId),
      maxMarks: Number(v.maxMarks),
      assessmentDate: v.assessmentDate ? String(v.assessmentDate) : null
    };

    this.submitting.set(true);
    this.formError.set(null);

    const id = this.editingId();
    const req$ = id
      ? this.assessmentService.update(id, payload)
      : this.assessmentService.create(payload);

    req$.subscribe({
      next: () => {
        this.submitting.set(false);
        this.formModalOpen.set(false);
        this.notify.success(
          id ? 'Assessment updated successfully.' : 'Assessment created in DRAFT status.'
        );
        this.loadData();
      },
      error: (err) => {
        this.submitting.set(false);
        this.formError.set(extractApiErrorMessage(err));
      }
    });
  }

  viewAssessment(id: number): void {
    this.assessmentService.getById(id).subscribe({
      next: (a) => this.selectedAssessment.set(a)
    });
  }

  async submitAssessment(item: InternalAssessment): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: 'Submit Assessment',
      message: `Submit "${item.assessmentName}"? Backend requires at least 1 mark entry and changes status from DRAFT to SUBMITTED.`,
      confirmText: 'Submit Assessment',
      variant: 'primary'
    });
    if (!confirmed) return;

    this.assessmentService.submit(item.id).subscribe({
      next: () => {
        this.notify.success('Assessment submitted.');
        this.loadData();
      }
    });
  }

  async lockAssessment(item: InternalAssessment): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: 'Lock Assessment',
      message: `Lock "${item.assessmentName}"? Marks will become strictly read-only until unlocked.`,
      confirmText: 'Lock Assessment',
      variant: 'warning'
    });
    if (!confirmed) return;

    this.assessmentService.lock(item.id).subscribe({
      next: () => {
        this.notify.success('Assessment locked.');
        this.loadData();
      }
    });
  }

  async unlockAssessment(item: InternalAssessment): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: 'Unlock Assessment',
      message: `Unlock "${item.assessmentName}"? Backend resets status to DRAFT and clears submittedAt & lockedAt timestamps.`,
      confirmText: 'Unlock to DRAFT',
      variant: 'danger'
    });
    if (!confirmed) return;

    this.assessmentService.unlock(item.id).subscribe({
      next: () => {
        this.notify.success('Assessment unlocked back to DRAFT.');
        this.loadData();
      }
    });
  }

  openBulkModal(): void {
    this.bulkError.set(null);
    this.bulkForm.setControl('rows', this.fb.array([this.createBulkRowGroup()]));
    this.bulkModalOpen.set(true);
  }

  addBulkRow(): void {
    this.bulkRows.push(this.createBulkRowGroup());
  }

  removeBulkRow(index: number): void {
    this.bulkRows.removeAt(index);
  }

  submitBulk(): void {
    if (this.bulkForm.invalid) {
      this.bulkForm.markAllAsTouched();
      this.bulkError.set('Please complete all required fields in every row.');
      return;
    }

    const payload: CreateAssessmentRequest[] = this.bulkRows.controls.map((ctrl) => {
      const v = ctrl.value;
      return {
        assessmentName: String(v.assessmentName).trim(),
        assessmentType: String(v.assessmentType).trim(),
        academicYearId: Number(v.academicYearId),
        semesterId: Number(v.semesterId),
        subjectId: Number(v.subjectId),
        maxMarks: Number(v.maxMarks),
        assessmentDate: v.assessmentDate ? String(v.assessmentDate) : null
      };
    });

    this.submitting.set(true);
    this.bulkError.set(null);

    this.assessmentService.createBulk(payload).subscribe({
      next: (created) => {
        this.submitting.set(false);
        this.bulkModalOpen.set(false);
        this.notify.success(`Created ${created.length} assessment(s).`);
        this.loadData();
      },
      error: (err) => {
        this.submitting.set(false);
        this.bulkError.set(extractApiErrorMessage(err));
      }
    });
  }

  private createBulkRowGroup() {
    return this.fb.group({
      assessmentName: ['', [Validators.required, Validators.maxLength(100)]],
      assessmentType: ['INTERNAL', [Validators.required, Validators.maxLength(50)]],
      academicYearId: [1, [Validators.required]],
      semesterId: [1, [Validators.required]],
      subjectId: [null as number | null, [Validators.required]],
      maxMarks: [50, [Validators.required, Validators.min(0.01)]],
      assessmentDate: ['']
    });
  }
}
