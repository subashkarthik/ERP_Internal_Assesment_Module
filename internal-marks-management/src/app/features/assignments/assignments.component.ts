import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { forkJoin } from 'rxjs';
import { extractApiErrorMessage } from '../../core/interceptors/http-error.interceptor';
import { AssignmentService } from '../../core/services/assignment.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { FacultyService } from '../../core/services/faculty.service';
import { GuideService } from '../../core/services/guide.service';
import { NotificationService } from '../../core/services/notification.service';
import { SubjectService } from '../../core/services/subject.service';
import { PaginationComponent } from '../../shared/components/pagination.component';
import {
  CreateFacultySubjectAssignmentRequest,
  FacultySubjectAssignment,
  InternalFaculty,
  InternalSubject
} from '../../shared/models/erp.models';

@Component({
  selector: 'app-assignments',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, DatePipe, PaginationComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Faculty–Subject Assignments</h1>
        <p class="page-subtitle">
          Map active faculty members to active subjects, run bulk assignments, or deactivate allocations.
        </p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-secondary" (click)="openBulkModal()">Bulk Assign</button>
        <button type="button" class="btn btn-primary" (click)="openCreateModal()">+ Assign Subject</button>
      </div>
    </div>

    @if (guideService.showGuides()) {
      <div class="guide-banner">
        <div class="guide-banner-left">
          <div class="guide-icon">1</div>
          <div>
            <strong>Step 1 of Exam Workflow:</strong> Link each active subject to the faculty member teaching it. Duplicate faculty–subject pairs or inactive entries are automatically blocked.
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" (click)="guideService.toggleGuides()">Dismiss</button>
      </div>
    }

    <div class="mini-kpi-grid">
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Total Assignments</div>
          <div class="mini-kpi-val">{{ assignments().length }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--accent-primary);"></span>
      </div>
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Active Mappings</div>
          <div class="mini-kpi-val">{{ activeCount() }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--success);"></span>
      </div>
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Deactivated</div>
          <div class="mini-kpi-val">{{ assignments().length - activeCount() }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--danger);"></span>
      </div>
    </div>

    <div class="erp-card">
      <div class="filter-bar">
        <div class="pill-tabs">
          <button
            type="button"
            class="pill-tab"
            [class.active]="statusFilter() === 'ALL'"
            (click)="onServerFilter('status', 'ALL')"
          >
            All <span class="pill-tab-count">{{ assignments().length }}</span>
          </button>
          <button
            type="button"
            class="pill-tab"
            [class.active]="statusFilter() === 'ACTIVE'"
            (click)="onServerFilter('status', 'ACTIVE')"
          >
            Active <span class="pill-tab-count">{{ activeCount() }}</span>
          </button>
          <button
            type="button"
            class="pill-tab"
            [class.active]="statusFilter() === 'INACTIVE'"
            (click)="onServerFilter('status', 'INACTIVE')"
          >
            Inactive <span class="pill-tab-count">{{ assignments().length - activeCount() }}</span>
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
            placeholder="Search faculty, employee no., or subject..."
            [ngModel]="searchTerm()"
            (ngModelChange)="onSearchChange($event)"
          />
        </div>

        <select
          class="form-select form-select-inline"
          [ngModel]="facultyFilter()"
          (ngModelChange)="onServerFilter('faculty', $event)"
        >
          <option value="">All Faculty</option>
          @for (f of faculties(); track f.id) {
            <option [value]="f.id">{{ f.facultyName }} ({{ f.employeeNumber }})</option>
          }
        </select>

        <select
          class="form-select form-select-inline"
          [ngModel]="subjectFilter()"
          (ngModelChange)="onServerFilter('subject', $event)"
        >
          <option value="">All Subjects</option>
          @for (s of subjects(); track s.id) {
            <option [value]="s.id">{{ s.subjectCode }} - {{ s.subjectName }}</option>
          }
        </select>

        <button type="button" class="btn btn-secondary btn-sm" (click)="loadData()">Refresh</button>
      </div>

      @if (loading()) {
        <div class="loading-state">
          <span class="spinner"></span>
          <span>Loading assignments...</span>
        </div>
      } @else if (filteredAssignments().length === 0) {
        <div class="empty-state">
          <div class="empty-state-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M16 3h5v5" />
              <path d="M8 3H3v5" />
              <path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3" />
              <path d="m15 9 6-6" />
            </svg>
          </div>
          <div class="cell-primary">No assignments found</div>
          <p class="cell-secondary">Create a new faculty–subject mapping or clear filters.</p>
        </div>
      } @else {
        <div class="table-responsive">
          <table class="erp-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Faculty</th>
                <th>Subject</th>
                <th>Semester</th>
                <th>Assigned Date</th>
                <th>Status</th>
                <th style="text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (item of pagedAssignments(); track item.id) {
                <tr>
                  <td>#{{ item.id }}</td>
                  <td>
                    <div class="entity-cell">
                      <div class="avatar-badge avatar-asg">{{ initials(item.faculty.facultyName) }}</div>
                      <div>
                        <div class="cell-primary">{{ item.faculty.facultyName }}</div>
                        <div class="cell-secondary">
                          {{ item.faculty.employeeNumber }} &middot; {{ item.faculty.departmentName }}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div class="cell-primary">
                      <span class="mono-code">{{ item.subject.subjectCode }}</span>
                      {{ item.subject.subjectName }}
                    </div>
                    <div class="cell-secondary">{{ item.subject.departmentName }}</div>
                  </td>
                  <td>Sem {{ item.subject.semester }}</td>
                  <td>{{ item.assignedAt | date: 'dd MMM yyyy, HH:mm' }}</td>
                  <td>
                    <span class="badge" [class.badge-success]="item.active" [class.badge-danger]="!item.active">
                      <span class="badge-dot"></span>
                      {{ item.active ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td>
                    <div class="row-actions">
                      @if (item.active) {
                        <button type="button" class="btn btn-danger btn-sm" (click)="deactivate(item)">
                          Deactivate
                        </button>
                      } @else {
                        <span class="cell-secondary">Deactivated</span>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <app-pagination
          [totalItems]="filteredAssignments().length"
          [currentPage]="currentPage()"
          [pageSize]="pageSize()"
          (pageChange)="currentPage.set($event)"
          (pageSizeChange)="pageSize.set($event)"
        />
      }
    </div>

    <!-- Single Assign Modal -->
    @if (formModalOpen()) {
      <div class="modal-backdrop" (click)="formModalOpen.set(false)">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3 class="modal-title">Assign Subject to Faculty</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="formModalOpen.set(false)">
              &times;
            </button>
          </div>
          <form [formGroup]="assignForm" (ngSubmit)="submitSingle()">
            <div class="modal-body">
              @if (formError()) {
                <div class="alert-banner alert-danger">{{ formError() }}</div>
              }
              <div class="alert-banner alert-info">
                Only active faculty and active subjects can be assigned. Duplicate pairs are rejected by the backend.
              </div>

              <div class="form-grid">
                <div class="form-group full-width">
                  <label class="form-label">Select Active Faculty <span class="required">*</span></label>
                  <select class="form-select" formControlName="facultyId">
                    <option [ngValue]="null">-- Choose Faculty --</option>
                    @for (f of activeFaculties(); track f.id) {
                      <option [ngValue]="f.id">
                        {{ f.facultyName }} ({{ f.employeeNumber }} &middot; {{ f.departmentName }})
                      </option>
                    }
                  </select>
                </div>

                <div class="form-group full-width">
                  <label class="form-label">Select Active Subject <span class="required">*</span></label>
                  <select class="form-select" formControlName="subjectId">
                    <option [ngValue]="null">-- Choose Subject --</option>
                    @for (s of activeSubjects(); track s.id) {
                      <option [ngValue]="s.id">
                        {{ s.subjectCode }} - {{ s.subjectName }} (Sem {{ s.semester }})
                      </option>
                    }
                  </select>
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
                Assign Subject
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Bulk Assign Modal -->
    @if (bulkModalOpen()) {
      <div class="modal-backdrop" (click)="bulkModalOpen.set(false)">
        <div class="modal-panel modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3 class="modal-title">Bulk Faculty–Subject Assignment</h3>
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
                <span class="field-hint">Add multiple faculty–subject pairs and assign in one batch.</span>
                <button type="button" class="btn btn-secondary btn-sm" (click)="addBulkRow()">+ Add Row</button>
              </div>
              <div formArrayName="rows" class="bulk-rows">
                @for (row of bulkRows.controls; track $index) {
                  <div [formGroupName]="$index" class="bulk-row-card">
                    <div class="bulk-row-grid">
                      <select class="form-select" formControlName="facultyId">
                        <option [ngValue]="null">Select Faculty *</option>
                        @for (f of activeFaculties(); track f.id) {
                          <option [ngValue]="f.id">{{ f.facultyName }} ({{ f.employeeNumber }})</option>
                        }
                      </select>
                      <select class="form-select" formControlName="subjectId">
                        <option [ngValue]="null">Select Subject *</option>
                        @for (s of activeSubjects(); track s.id) {
                          <option [ngValue]="s.id">{{ s.subjectCode }} - {{ s.subjectName }}</option>
                        }
                      </select>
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
                Assign {{ bulkRows.length }} Pair(s)
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .avatar-asg {
        background: var(--violet-soft);
        color: var(--violet);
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
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.65rem;
      }

      @media (max-width: 640px) {
        .bulk-row-grid {
          grid-template-columns: 1fr;
        }
      }
    `
  ]
})
export class AssignmentsComponent implements OnInit {
  private readonly assignmentService = inject(AssignmentService);
  private readonly facultyService = inject(FacultyService);
  private readonly subjectService = inject(SubjectService);
  private readonly fb = inject(FormBuilder);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmDialogService);
  readonly guideService = inject(GuideService);

  readonly assignments = signal<FacultySubjectAssignment[]>([]);
  readonly faculties = signal<InternalFaculty[]>([]);
  readonly subjects = signal<InternalSubject[]>([]);
  readonly loading = signal(false);
  readonly submitting = signal(false);

  readonly searchTerm = signal('');
  readonly facultyFilter = signal('');
  readonly subjectFilter = signal('');
  readonly statusFilter = signal<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);

  readonly formModalOpen = signal(false);
  readonly formError = signal<string | null>(null);

  readonly bulkModalOpen = signal(false);
  readonly bulkError = signal<string | null>(null);

  readonly activeCount = computed(() => this.assignments().filter((a) => a.active).length);
  readonly activeFaculties = computed(() => this.faculties().filter((f) => f.active));
  readonly activeSubjects = computed(() => this.subjects().filter((s) => s.active));

  readonly filteredAssignments = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    const facId = this.facultyFilter();
    const subId = this.subjectFilter();
    const status = this.statusFilter();

    return this.assignments().filter((a) => {
      if (facId && String(a.faculty.id) !== facId) return false;
      if (subId && String(a.subject.id) !== subId) return false;
      if (status === 'ACTIVE' && !a.active) return false;
      if (status === 'INACTIVE' && a.active) return false;
      if (q) {
        const hay = `${a.faculty.facultyName} ${a.faculty.employeeNumber} ${a.subject.subjectCode} ${a.subject.subjectName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly pagedAssignments = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredAssignments().slice(start, start + this.pageSize());
  });

  readonly assignForm = this.fb.group({
    facultyId: [null as number | null, [Validators.required, Validators.min(1)]],
    subjectId: [null as number | null, [Validators.required, Validators.min(1)]]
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
      assignments: this.assignmentService.getAll(),
      faculties: this.facultyService.getAll(),
      subjects: this.subjectService.getAll()
    }).subscribe({
      next: (res) => {
        this.assignments.set(res.assignments);
        this.faculties.set(res.faculties);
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

  onServerFilter(kind: 'faculty' | 'subject' | 'status', value: string): void {
    if (kind === 'faculty') {
      this.facultyFilter.set(value);
      this.subjectFilter.set('');
      if (value) {
        this.loading.set(true);
        this.assignmentService.getByFaculty(Number(value)).subscribe({
          next: (list) => {
            this.assignments.set(list);
            this.loading.set(false);
          },
          error: () => this.loading.set(false)
        });
      } else {
        this.reloadAssignments();
      }
    } else if (kind === 'subject') {
      this.subjectFilter.set(value);
      this.facultyFilter.set('');
      if (value) {
        this.loading.set(true);
        this.assignmentService.getBySubject(Number(value)).subscribe({
          next: (list) => {
            this.assignments.set(list);
            this.loading.set(false);
          },
          error: () => this.loading.set(false)
        });
      } else {
        this.reloadAssignments();
      }
    } else {
      this.statusFilter.set(value as 'ALL' | 'ACTIVE' | 'INACTIVE');
      if (value === 'ACTIVE' && !this.facultyFilter() && !this.subjectFilter()) {
        this.loading.set(true);
        this.assignmentService.getActive().subscribe({
          next: (list) => {
            this.assignments.set(list);
            this.loading.set(false);
          },
          error: () => this.loading.set(false)
        });
      } else if (value === 'ALL' && !this.facultyFilter() && !this.subjectFilter()) {
        this.reloadAssignments();
      }
    }
    this.currentPage.set(1);
  }

  private reloadAssignments(): void {
    this.loading.set(true);
    this.assignmentService.getAll().subscribe({
      next: (list) => {
        this.assignments.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  openCreateModal(): void {
    this.formError.set(null);
    this.assignForm.reset({ facultyId: null, subjectId: null });
    this.formModalOpen.set(true);
  }

  submitSingle(): void {
    if (this.assignForm.invalid) {
      this.assignForm.markAllAsTouched();
      this.formError.set('Please select both a faculty member and a subject.');
      return;
    }

    const { facultyId, subjectId } = this.assignForm.getRawValue();
    this.submitting.set(true);
    this.formError.set(null);

    this.assignmentService.assign(Number(facultyId), Number(subjectId)).subscribe({
      next: () => {
        this.submitting.set(false);
        this.formModalOpen.set(false);
        this.notify.success('Subject assigned to faculty successfully.');
        this.reloadAssignments();
      },
      error: (err) => {
        this.submitting.set(false);
        this.formError.set(extractApiErrorMessage(err));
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
      this.bulkError.set('Please choose both faculty and subject in every row.');
      return;
    }

    const payload: CreateFacultySubjectAssignmentRequest[] = this.bulkRows.controls.map((ctrl) => ({
      facultyId: Number(ctrl.value.facultyId),
      subjectId: Number(ctrl.value.subjectId)
    }));

    this.submitting.set(true);
    this.bulkError.set(null);

    this.assignmentService.assignBulk(payload).subscribe({
      next: (created) => {
        this.submitting.set(false);
        this.bulkModalOpen.set(false);
        this.notify.success(`Assigned ${created.length} faculty–subject pair(s).`);
        this.reloadAssignments();
      },
      error: (err) => {
        this.submitting.set(false);
        this.bulkError.set(extractApiErrorMessage(err));
      }
    });
  }

  async deactivate(item: FacultySubjectAssignment): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: 'Deactivate Assignment',
      message: `Deactivate ${item.faculty.facultyName} from ${item.subject.subjectCode} (${item.subject.subjectName})? Note: Backend supports deactivation only (no re-activate endpoint).`,
      confirmText: 'Deactivate',
      variant: 'danger'
    });

    if (!confirmed) return;

    this.assignmentService.deactivate(item.id).subscribe({
      next: () => {
        this.notify.success('Assignment deactivated.');
        this.reloadAssignments();
      }
    });
  }

  initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
  }

  private createBulkRowGroup() {
    return this.fb.group({
      facultyId: [null as number | null, [Validators.required, Validators.min(1)]],
      subjectId: [null as number | null, [Validators.required, Validators.min(1)]]
    });
  }
}
