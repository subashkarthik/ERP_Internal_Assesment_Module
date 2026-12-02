import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { extractApiErrorMessage } from '../../core/interceptors/http-error.interceptor';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { GuideService } from '../../core/services/guide.service';
import { NotificationService } from '../../core/services/notification.service';
import { SubjectService } from '../../core/services/subject.service';
import { PaginationComponent } from '../../shared/components/pagination.component';
import {
  COMMON_DEPARTMENTS,
  CreateSubjectRequest,
  InternalSubject,
  SEMESTER_OPTIONS
} from '../../shared/models/erp.models';

@Component({
  selector: 'app-subjects',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, DatePipe, PaginationComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Subject Management</h1>
        <p class="page-subtitle">
          Configure academic subjects, codes, credits, maximum marks, and semester mappings.
        </p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-secondary" (click)="openBulkModal()">Bulk Create</button>
        <button type="button" class="btn btn-primary" (click)="openCreateModal()">+ Add Subject</button>
      </div>
    </div>

    @if (guideService.showGuides()) {
      <div class="guide-banner">
        <div class="guide-banner-left">
          <div class="guide-icon">i</div>
          <div>
            <strong>How Subjects work:</strong> Each subject has a unique code, semester, credits, and default max marks. Active subjects can be assigned to faculty and linked to internal assessments.
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" (click)="guideService.toggleGuides()">Dismiss</button>
      </div>
    }

    <div class="mini-kpi-grid">
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Total Subjects</div>
          <div class="mini-kpi-val">{{ subjects().length }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--accent-primary);"></span>
      </div>
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Active Subjects</div>
          <div class="mini-kpi-val">{{ activeCount() }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--success);"></span>
      </div>
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Total Credits</div>
          <div class="mini-kpi-val">{{ totalCredits() }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--violet);"></span>
      </div>
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Departments</div>
          <div class="mini-kpi-val">{{ departments().length }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--info);"></span>
      </div>
    </div>

    <div class="erp-card">
      <div class="filter-bar">
        <div class="pill-tabs">
          <button
            type="button"
            class="pill-tab"
            [class.active]="statusFilter() === 'ALL'"
            (click)="onFilterChange('status', 'ALL')"
          >
            All <span class="pill-tab-count">{{ subjects().length }}</span>
          </button>
          <button
            type="button"
            class="pill-tab"
            [class.active]="statusFilter() === 'ACTIVE'"
            (click)="onFilterChange('status', 'ACTIVE')"
          >
            Active <span class="pill-tab-count">{{ activeCount() }}</span>
          </button>
          <button
            type="button"
            class="pill-tab"
            [class.active]="statusFilter() === 'INACTIVE'"
            (click)="onFilterChange('status', 'INACTIVE')"
          >
            Inactive <span class="pill-tab-count">{{ subjects().length - activeCount() }}</span>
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
            placeholder="Search by subject code, name, or department..."
            [ngModel]="searchTerm()"
            (ngModelChange)="onSearchChange($event)"
          />
        </div>

        <select
          class="form-select form-select-inline"
          [ngModel]="departmentFilter()"
          (ngModelChange)="onFilterChange('dept', $event)"
        >
          <option value="">All Departments</option>
          @for (dept of departments(); track dept) {
            <option [value]="dept">{{ dept }}</option>
          }
        </select>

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

        <button type="button" class="btn btn-secondary btn-sm" (click)="loadSubjects()">Refresh</button>
      </div>

      @if (loading()) {
        <div class="loading-state">
          <span class="spinner"></span>
          <span>Loading subjects...</span>
        </div>
      } @else if (filteredSubjects().length === 0) {
        <div class="empty-state">
          <div class="empty-state-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
            </svg>
          </div>
          <div class="cell-primary">No subjects found</div>
          <p class="cell-secondary">Adjust search filters or add a new subject.</p>
        </div>
      } @else {
        <div class="table-responsive">
          <table class="erp-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Subject Name</th>
                <th>Department</th>
                <th>Semester</th>
                <th>Credits</th>
                <th>Max Marks</th>
                <th>Status</th>
                <th style="text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (subj of pagedSubjects(); track subj.id) {
                <tr>
                  <td><span class="mono-code">{{ subj.subjectCode }}</span></td>
                  <td class="cell-primary">{{ subj.subjectName }}</td>
                  <td>{{ subj.departmentName }}</td>
                  <td>Sem {{ subj.semester }}</td>
                  <td>{{ subj.credits }}</td>
                  <td><strong>{{ subj.maxMarks }}</strong></td>
                  <td>
                    <span class="badge" [class.badge-success]="subj.active" [class.badge-danger]="!subj.active">
                      <span class="badge-dot"></span>
                      {{ subj.active ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="btn btn-secondary btn-sm" (click)="viewSubject(subj.id)">
                        Details
                      </button>
                      <button type="button" class="btn btn-secondary btn-sm" (click)="openEditModal(subj)">
                        Edit
                      </button>
                      @if (subj.active) {
                        <button type="button" class="btn btn-danger btn-sm" (click)="toggleStatus(subj)">
                          Deactivate
                        </button>
                      } @else {
                        <button type="button" class="btn btn-success btn-sm" (click)="toggleStatus(subj)">
                          Activate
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
          [totalItems]="filteredSubjects().length"
          [currentPage]="currentPage()"
          [pageSize]="pageSize()"
          (pageChange)="currentPage.set($event)"
          (pageSizeChange)="pageSize.set($event)"
        />
      }
    </div>

    <!-- Create / Edit Modal -->
    @if (formModalOpen()) {
      <div class="modal-backdrop" (click)="formModalOpen.set(false)">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3 class="modal-title">{{ editingId() ? 'Edit Subject' : 'Create Subject' }}</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="formModalOpen.set(false)">
              &times;
            </button>
          </div>
          <form [formGroup]="subjectForm" (ngSubmit)="submitForm()">
            <div class="modal-body">
              @if (formError()) {
                <div class="alert-banner alert-danger">{{ formError() }}</div>
              }

              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Subject Code <span class="required">*</span></label>
                  <input
                    type="text"
                    class="form-control"
                    formControlName="subjectCode"
                    placeholder="e.g. CS401"
                    [class.is-invalid]="isInvalid('subjectCode')"
                  />
                  @if (isInvalid('subjectCode')) {
                    <span class="field-error">Subject code is required (max 30 chars).</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label">Subject Name <span class="required">*</span></label>
                  <input
                    type="text"
                    class="form-control"
                    formControlName="subjectName"
                    placeholder="e.g. Operating Systems"
                    [class.is-invalid]="isInvalid('subjectName')"
                  />
                  @if (isInvalid('subjectName')) {
                    <span class="field-error">Subject name is required (max 150 chars).</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label">Department Name <span class="required">*</span></label>
                  <input
                    type="text"
                    list="subject-dept-list"
                    class="form-control"
                    formControlName="departmentName"
                    placeholder="e.g. Computer Science"
                    [class.is-invalid]="isInvalid('departmentName')"
                  />
                  <datalist id="subject-dept-list">
                    @for (d of commonDepartments; track d) {
                      <option [value]="d"></option>
                    }
                  </datalist>
                  @if (isInvalid('departmentName')) {
                    <span class="field-error">Department name is required.</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label">Semester (1–8) <span class="required">*</span></label>
                  <select class="form-select" formControlName="semester">
                    @for (sem of semesterOptions; track sem) {
                      <option [ngValue]="sem">Semester {{ sem }}</option>
                    }
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Credits (1–10) <span class="required">*</span></label>
                  <input
                    type="number"
                    class="form-control"
                    formControlName="credits"
                    min="1"
                    max="10"
                    [class.is-invalid]="isInvalid('credits')"
                  />
                  @if (isInvalid('credits')) {
                    <span class="field-error">Credits must be between 1 and 10.</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label">Max Marks (1–1000) <span class="required">*</span></label>
                  <input
                    type="number"
                    class="form-control"
                    formControlName="maxMarks"
                    min="1"
                    max="1000"
                    [class.is-invalid]="isInvalid('maxMarks')"
                  />
                  @if (isInvalid('maxMarks')) {
                    <span class="field-error">Maximum marks must be between 1 and 1000.</span>
                  }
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
                {{ editingId() ? 'Save Changes' : 'Create Subject' }}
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
            <h3 class="modal-title">Bulk Create Subjects</h3>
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
                <span class="field-hint">Add multiple subjects and submit as a single batch.</span>
                <button type="button" class="btn btn-secondary btn-sm" (click)="addBulkRow()">+ Add Row</button>
              </div>
              <div formArrayName="rows" class="bulk-rows">
                @for (row of bulkRows.controls; track $index) {
                  <div [formGroupName]="$index" class="bulk-row-card">
                    <div class="bulk-row-grid">
                      <input class="form-control" formControlName="subjectCode" placeholder="Code *" />
                      <input class="form-control" formControlName="subjectName" placeholder="Subject Name *" />
                      <input class="form-control" formControlName="departmentName" placeholder="Department *" />
                      <select class="form-select" formControlName="semester">
                        @for (sem of semesterOptions; track sem) {
                          <option [ngValue]="sem">Sem {{ sem }}</option>
                        }
                      </select>
                      <input type="number" class="form-control" formControlName="credits" placeholder="Credits *" />
                      <input type="number" class="form-control" formControlName="maxMarks" placeholder="Max Marks *" />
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
                Create {{ bulkRows.length }} Subject(s)
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Slide-Over Detail Drawer -->
    @if (selectedSubject(); as s) {
      <div class="drawer-backdrop" (click)="selectedSubject.set(null)">
        <div class="drawer-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">{{ s.subjectName }}</h3>
              <div class="cell-secondary">{{ s.subjectCode }}</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" (click)="selectedSubject.set(null)">
              &times;
            </button>
          </div>
          <div class="drawer-body">
            <div class="detail-grid">
              <div class="detail-item">
                <div class="detail-label">Subject ID</div>
                <div class="detail-value">#{{ s.id }}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Status</div>
                <div class="detail-value">
                  <span class="badge" [class.badge-success]="s.active" [class.badge-danger]="!s.active">
                    <span class="badge-dot"></span>
                    {{ s.active ? 'Active' : 'Inactive' }}
                  </span>
                </div>
              </div>
              <div class="detail-item full-span">
                <div class="detail-label">Department</div>
                <div class="detail-value">{{ s.departmentName }}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Semester</div>
                <div class="detail-value">Semester {{ s.semester }}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Credits / Max Marks</div>
                <div class="detail-value">{{ s.credits }} credits &middot; {{ s.maxMarks }} max</div>
              </div>
              <div class="detail-item full-span">
                <div class="detail-label">Created At</div>
                <div class="detail-value">{{ s.createdAt | date: 'medium' }}</div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button
              type="button"
              class="btn btn-secondary"
              (click)="openEditModal(s); selectedSubject.set(null)"
            >
              Edit Subject
            </button>
            <button type="button" class="btn btn-primary" (click)="selectedSubject.set(null)">Done</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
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
        grid-template-columns: repeat(auto-fit, minmax(125px, 1fr));
        gap: 0.5rem;
      }

      .full-span {
        grid-column: 1 / -1;
      }
    `
  ]
})
export class SubjectsComponent implements OnInit {
  private readonly subjectService = inject(SubjectService);
  private readonly fb = inject(FormBuilder);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmDialogService);
  readonly guideService = inject(GuideService);

  readonly semesterOptions = SEMESTER_OPTIONS;
  readonly commonDepartments = COMMON_DEPARTMENTS;

  readonly subjects = signal<InternalSubject[]>([]);
  readonly loading = signal(false);
  readonly submitting = signal(false);

  readonly searchTerm = signal('');
  readonly departmentFilter = signal('');
  readonly semesterFilter = signal('');
  readonly statusFilter = signal<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);

  readonly formModalOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly formError = signal<string | null>(null);

  readonly bulkModalOpen = signal(false);
  readonly bulkError = signal<string | null>(null);

  readonly selectedSubject = signal<InternalSubject | null>(null);

  readonly activeCount = computed(() => this.subjects().filter((s) => s.active).length);
  readonly totalCredits = computed(() =>
    this.subjects().reduce((sum, s) => sum + (s.credits || 0), 0)
  );

  readonly departments = computed(() =>
    Array.from(new Set(this.subjects().map((s) => s.departmentName))).sort()
  );

  readonly filteredSubjects = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    const dept = this.departmentFilter();
    const sem = this.semesterFilter();
    const status = this.statusFilter();

    return this.subjects().filter((s) => {
      if (dept && s.departmentName !== dept) return false;
      if (sem && String(s.semester) !== sem) return false;
      if (status === 'ACTIVE' && !s.active) return false;
      if (status === 'INACTIVE' && s.active) return false;
      if (q) {
        const hay = `${s.subjectCode} ${s.subjectName} ${s.departmentName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly pagedSubjects = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredSubjects().slice(start, start + this.pageSize());
  });

  readonly subjectForm = this.fb.nonNullable.group({
    subjectCode: ['', [Validators.required, Validators.maxLength(30)]],
    subjectName: ['', [Validators.required, Validators.maxLength(150)]],
    departmentName: ['', [Validators.required, Validators.maxLength(100)]],
    semester: [1, [Validators.required, Validators.min(1), Validators.max(8)]],
    credits: [4, [Validators.required, Validators.min(1), Validators.max(10)]],
    maxMarks: [100, [Validators.required, Validators.min(1), Validators.max(1000)]]
  });

  readonly bulkForm = this.fb.group({
    rows: this.fb.array([this.createBulkRowGroup()])
  });

  get bulkRows(): FormArray {
    return this.bulkForm.get('rows') as FormArray;
  }

  ngOnInit(): void {
    this.loadSubjects();
  }

  loadSubjects(): void {
    this.loading.set(true);
    this.subjectService.getAll().subscribe({
      next: (list) => {
        this.subjects.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.currentPage.set(1);
  }

  onFilterChange(type: 'dept' | 'sem' | 'status', value: string): void {
    if (type === 'dept') this.departmentFilter.set(value);
    if (type === 'sem') this.semesterFilter.set(value);
    if (type === 'status') this.statusFilter.set(value as 'ALL' | 'ACTIVE' | 'INACTIVE');
    this.currentPage.set(1);
  }

  openCreateModal(): void {
    this.editingId.set(null);
    this.formError.set(null);
    this.subjectForm.reset({
      subjectCode: '',
      subjectName: '',
      departmentName: '',
      semester: 1,
      credits: 4,
      maxMarks: 100
    });
    this.formModalOpen.set(true);
  }

  openEditModal(subj: InternalSubject): void {
    this.editingId.set(subj.id);
    this.formError.set(null);
    this.subjectForm.reset({
      subjectCode: subj.subjectCode,
      subjectName: subj.subjectName,
      departmentName: subj.departmentName,
      semester: subj.semester,
      credits: subj.credits,
      maxMarks: subj.maxMarks
    });
    this.formModalOpen.set(true);
  }

  isInvalid(controlName: string): boolean {
    const ctrl = this.subjectForm.get(controlName);
    return Boolean(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  submitForm(): void {
    if (this.subjectForm.invalid) {
      this.subjectForm.markAllAsTouched();
      return;
    }

    const raw = this.subjectForm.getRawValue();
    const payload: CreateSubjectRequest = {
      subjectCode: raw.subjectCode.trim(),
      subjectName: raw.subjectName.trim(),
      departmentName: raw.departmentName.trim(),
      semester: Number(raw.semester),
      credits: Number(raw.credits),
      maxMarks: Number(raw.maxMarks)
    };

    this.submitting.set(true);
    this.formError.set(null);

    const id = this.editingId();
    const req$ = id ? this.subjectService.update(id, payload) : this.subjectService.create(payload);

    req$.subscribe({
      next: () => {
        this.submitting.set(false);
        this.formModalOpen.set(false);
        this.notify.success(id ? 'Subject updated successfully.' : 'Subject created successfully.');
        this.loadSubjects();
      },
      error: (err) => {
        this.submitting.set(false);
        this.formError.set(extractApiErrorMessage(err));
      }
    });
  }

  viewSubject(id: number): void {
    this.subjectService.getById(id).subscribe({
      next: (s) => this.selectedSubject.set(s)
    });
  }

  async toggleStatus(subj: InternalSubject): Promise<void> {
    const action = subj.active ? 'Deactivate' : 'Activate';
    const confirmed = await this.confirm.confirm({
      title: `${action} Subject`,
      message: `Are you sure you want to ${action.toLowerCase()} ${subj.subjectCode} - ${subj.subjectName}?`,
      confirmText: action,
      variant: subj.active ? 'danger' : 'primary'
    });

    if (!confirmed) return;

    const req$ = subj.active
      ? this.subjectService.deactivate(subj.id)
      : this.subjectService.activate(subj.id);

    req$.subscribe({
      next: () => {
        this.notify.success(`Subject ${action.toLowerCase()}d successfully.`);
        this.loadSubjects();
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

    const payload: CreateSubjectRequest[] = this.bulkRows.controls.map((ctrl) => {
      const v = ctrl.value;
      return {
        subjectCode: String(v.subjectCode).trim(),
        subjectName: String(v.subjectName).trim(),
        departmentName: String(v.departmentName).trim(),
        semester: Number(v.semester),
        credits: Number(v.credits),
        maxMarks: Number(v.maxMarks)
      };
    });

    this.submitting.set(true);
    this.bulkError.set(null);

    this.subjectService.createBulk(payload).subscribe({
      next: (created) => {
        this.submitting.set(false);
        this.bulkModalOpen.set(false);
        this.notify.success(`Created ${created.length} subject(s).`);
        this.loadSubjects();
      },
      error: (err) => {
        this.submitting.set(false);
        this.bulkError.set(extractApiErrorMessage(err));
      }
    });
  }

  private createBulkRowGroup() {
    return this.fb.nonNullable.group({
      subjectCode: ['', [Validators.required, Validators.maxLength(30)]],
      subjectName: ['', [Validators.required, Validators.maxLength(150)]],
      departmentName: ['Computer Science', [Validators.required, Validators.maxLength(100)]],
      semester: [1, [Validators.required, Validators.min(1), Validators.max(8)]],
      credits: [4, [Validators.required, Validators.min(1), Validators.max(10)]],
      maxMarks: [100, [Validators.required, Validators.min(1), Validators.max(1000)]]
    });
  }
}
