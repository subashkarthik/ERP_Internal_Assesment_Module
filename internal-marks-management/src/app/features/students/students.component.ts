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
import { StudentService } from '../../core/services/student.service';
import { PaginationComponent } from '../../shared/components/pagination.component';
import {
  COMMON_DEPARTMENTS,
  CreateStudentRequest,
  InternalStudent,
  SEMESTER_OPTIONS
} from '../../shared/models/erp.models';

@Component({
  selector: 'app-students',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, DatePipe, PaginationComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Student Directory</h1>
        <p class="page-subtitle">
          Manage enrolled students, register numbers, department, year, semester, and active status.
        </p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-secondary" (click)="openBulkModal()">Bulk Import</button>
        <button type="button" class="btn btn-primary" (click)="openCreateModal()">+ Add Student</button>
      </div>
    </div>

    @if (guideService.showGuides()) {
      <div class="guide-banner">
        <div class="guide-banner-left">
          <div class="guide-icon">i</div>
          <div>
            <strong>How Students work:</strong> Add students individually or use <em>Bulk Import</em>. Only <strong>Active</strong> students can receive internal marks; deactivated students are safely blocked from marks entry.
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" (click)="guideService.toggleGuides()">Dismiss</button>
      </div>
    }

    <div class="mini-kpi-grid">
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Total Enrolled</div>
          <div class="mini-kpi-val">{{ students().length }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--accent-primary);"></span>
      </div>
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Active Students</div>
          <div class="mini-kpi-val">{{ activeCount() }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--success);"></span>
      </div>
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Inactive Students</div>
          <div class="mini-kpi-val">{{ students().length - activeCount() }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--danger);"></span>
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
            All <span class="pill-tab-count">{{ students().length }}</span>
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
            Inactive <span class="pill-tab-count">{{ students().length - activeCount() }}</span>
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
            placeholder="Search register number, name, email..."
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

        <button type="button" class="btn btn-secondary btn-sm" (click)="loadStudents()">Refresh</button>
      </div>

      @if (loading()) {
        <div class="loading-state">
          <span class="spinner"></span>
          <span>Loading students...</span>
        </div>
      } @else if (filteredStudents().length === 0) {
        <div class="empty-state">
          <div class="empty-state-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
            </svg>
          </div>
          <div class="cell-primary">No students match the current filters</div>
          <p class="cell-secondary">Adjust filters or add a new student record.</p>
        </div>
      } @else {
        <div class="table-responsive">
          <table class="erp-table">
            <thead>
              <tr>
                <th>Reg. Number</th>
                <th>Student</th>
                <th>Department</th>
                <th>Year / Sem</th>
                <th>Section</th>
                <th>Status</th>
                <th style="text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (student of pagedStudents(); track student.id) {
                <tr>
                  <td><span class="mono-code">{{ student.registerNumber }}</span></td>
                  <td>
                    <div class="entity-cell">
                      <div class="avatar-badge avatar-stu">{{ initials(student.studentName) }}</div>
                      <div>
                        <div class="cell-primary">{{ student.studentName }}</div>
                        <div class="cell-secondary">{{ student.email || 'No email' }}</div>
                      </div>
                    </div>
                  </td>
                  <td>{{ student.departmentName }}</td>
                  <td>Year {{ student.currentYear }} &middot; Sem {{ student.semester }}</td>
                  <td>{{ student.section || '—' }}</td>
                  <td>
                    <span class="badge" [class.badge-success]="student.active" [class.badge-danger]="!student.active">
                      <span class="badge-dot"></span>
                      {{ student.active ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="btn btn-secondary btn-sm" (click)="viewStudent(student.id)">
                        Details
                      </button>
                      <button type="button" class="btn btn-secondary btn-sm" (click)="openEditModal(student)">
                        Edit
                      </button>
                      @if (student.active) {
                        <button type="button" class="btn btn-danger btn-sm" (click)="toggleStatus(student)">
                          Deactivate
                        </button>
                      } @else {
                        <button type="button" class="btn btn-success btn-sm" (click)="toggleStatus(student)">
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
          [totalItems]="filteredStudents().length"
          [currentPage]="currentPage()"
          [pageSize]="pageSize()"
          (pageChange)="currentPage.set($event)"
          (pageSizeChange)="pageSize.set($event)"
        />
      }
    </div>

    <!-- Create / Edit Modal -->
    @if (formModalOpen()) {
      <div class="modal-backdrop" (click)="closeFormModal()">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3 class="modal-title">{{ editingId() ? 'Edit Student' : 'Add New Student' }}</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="closeFormModal()">&times;</button>
          </div>
          <form [formGroup]="studentForm" (ngSubmit)="submitForm()">
            <div class="modal-body">
              @if (formError()) {
                <div class="alert-banner alert-danger">{{ formError() }}</div>
              }

              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Register Number <span class="required">*</span></label>
                  <input
                    type="text"
                    class="form-control"
                    formControlName="registerNumber"
                    placeholder="e.g. 2026CSE015"
                    [class.is-invalid]="isInvalid('registerNumber')"
                  />
                  @if (isInvalid('registerNumber')) {
                    <span class="field-error">Register number is required (max 30 chars).</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label">Student Name <span class="required">*</span></label>
                  <input
                    type="text"
                    class="form-control"
                    formControlName="studentName"
                    placeholder="Full name"
                    [class.is-invalid]="isInvalid('studentName')"
                  />
                  @if (isInvalid('studentName')) {
                    <span class="field-error">Student name is required (max 100 chars).</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label">Department Name <span class="required">*</span></label>
                  <input
                    type="text"
                    list="student-dept-list"
                    class="form-control"
                    formControlName="departmentName"
                    placeholder="e.g. Computer Science"
                    [class.is-invalid]="isInvalid('departmentName')"
                  />
                  <datalist id="student-dept-list">
                    @for (d of commonDepartments; track d) {
                      <option [value]="d"></option>
                    }
                  </datalist>
                  @if (isInvalid('departmentName')) {
                    <span class="field-error">Department name is required.</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label">Email</label>
                  <input
                    type="email"
                    class="form-control"
                    formControlName="email"
                    placeholder="student@college.edu"
                    [class.is-invalid]="isInvalid('email')"
                  />
                  @if (isInvalid('email')) {
                    <span class="field-error">Enter a valid email address.</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label">Current Year (1–4) <span class="required">*</span></label>
                  <select class="form-select" formControlName="currentYear">
                    <option [ngValue]="1">Year 1</option>
                    <option [ngValue]="2">Year 2</option>
                    <option [ngValue]="3">Year 3</option>
                    <option [ngValue]="4">Year 4</option>
                  </select>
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
                  <label class="form-label">Section</label>
                  <input
                    type="text"
                    class="form-control"
                    formControlName="section"
                    placeholder="e.g. A"
                    maxlength="10"
                  />
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="closeFormModal()">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="submitting()">
                @if (submitting()) {
                  <span class="spinner"></span>
                }
                {{ editingId() ? 'Save Changes' : 'Create Student' }}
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
            <h3 class="modal-title">Bulk Create Students</h3>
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
                <span class="field-hint">
                  Add multiple students below and import them together in a single batch.
                </span>
                <button type="button" class="btn btn-secondary btn-sm" (click)="addBulkRow()">+ Add Row</button>
              </div>

              <div formArrayName="rows" class="bulk-rows">
                @for (row of bulkRows.controls; track $index) {
                  <div [formGroupName]="$index" class="bulk-row-card">
                    <div class="bulk-row-grid">
                      <input class="form-control" formControlName="registerNumber" placeholder="Reg No *" />
                      <input class="form-control" formControlName="studentName" placeholder="Student Name *" />
                      <input class="form-control" formControlName="departmentName" placeholder="Department *" />
                      <select class="form-select" formControlName="currentYear">
                        <option [ngValue]="1">Yr 1</option>
                        <option [ngValue]="2">Yr 2</option>
                        <option [ngValue]="3">Yr 3</option>
                        <option [ngValue]="4">Yr 4</option>
                      </select>
                      <select class="form-select" formControlName="semester">
                        @for (sem of semesterOptions; track sem) {
                          <option [ngValue]="sem">Sem {{ sem }}</option>
                        }
                      </select>
                      <input class="form-control" formControlName="section" placeholder="Sec" />
                      <input class="form-control" formControlName="email" placeholder="Email" />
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
                Import {{ bulkRows.length }} Student(s)
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Slide-Over Detail Drawer -->
    @if (selectedStudent(); as st) {
      <div class="drawer-backdrop" (click)="selectedStudent.set(null)">
        <div class="drawer-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div class="entity-cell">
              <div class="avatar-badge avatar-stu">{{ initials(st.studentName) }}</div>
              <div>
                <h3 class="modal-title">{{ st.studentName }}</h3>
                <div class="cell-secondary">{{ st.registerNumber }}</div>
              </div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" (click)="selectedStudent.set(null)">
              &times;
            </button>
          </div>
          <div class="drawer-body">
            <div class="detail-grid">
              <div class="detail-item">
                <div class="detail-label">Student ID</div>
                <div class="detail-value">#{{ st.id }}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Status</div>
                <div class="detail-value">
                  <span class="badge" [class.badge-success]="st.active" [class.badge-danger]="!st.active">
                    <span class="badge-dot"></span>
                    {{ st.active ? 'Active' : 'Inactive' }}
                  </span>
                </div>
              </div>
              <div class="detail-item full-span">
                <div class="detail-label">Department</div>
                <div class="detail-value">{{ st.departmentName }}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Academic Year / Semester</div>
                <div class="detail-value">Year {{ st.currentYear }} &middot; Sem {{ st.semester }}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Section</div>
                <div class="detail-value">{{ st.section || '—' }}</div>
              </div>
              <div class="detail-item full-span">
                <div class="detail-label">Email Address</div>
                <div class="detail-value">{{ st.email || '—' }}</div>
              </div>
              <div class="detail-item full-span">
                <div class="detail-label">Created At</div>
                <div class="detail-value">{{ st.createdAt | date: 'medium' }}</div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button
              type="button"
              class="btn btn-secondary"
              (click)="openEditModal(st); selectedStudent.set(null)"
            >
              Edit Student
            </button>
            <button type="button" class="btn btn-primary" (click)="selectedStudent.set(null)">Done</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .avatar-stu {
        background: var(--accent-primary-soft);
        color: var(--accent-primary);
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
        grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
        gap: 0.5rem;
      }

      .full-span {
        grid-column: 1 / -1;
      }
    `
  ]
})
export class StudentsComponent implements OnInit {
  private readonly studentService = inject(StudentService);
  private readonly fb = inject(FormBuilder);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmDialogService);
  readonly guideService = inject(GuideService);

  readonly semesterOptions = SEMESTER_OPTIONS;
  readonly commonDepartments = COMMON_DEPARTMENTS;

  readonly students = signal<InternalStudent[]>([]);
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

  readonly selectedStudent = signal<InternalStudent | null>(null);

  readonly activeCount = computed(() => this.students().filter((s) => s.active).length);

  readonly departments = computed(() =>
    Array.from(new Set(this.students().map((s) => s.departmentName))).sort()
  );

  readonly filteredStudents = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    const dept = this.departmentFilter();
    const sem = this.semesterFilter();
    const status = this.statusFilter();

    return this.students().filter((s) => {
      if (dept && s.departmentName !== dept) return false;
      if (sem && String(s.semester) !== sem) return false;
      if (status === 'ACTIVE' && !s.active) return false;
      if (status === 'INACTIVE' && s.active) return false;
      if (q) {
        const hay = `${s.registerNumber} ${s.studentName} ${s.departmentName} ${s.email ?? ''} ${s.section ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly pagedStudents = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredStudents().slice(start, start + this.pageSize());
  });

  readonly studentForm = this.fb.nonNullable.group({
    registerNumber: ['', [Validators.required, Validators.maxLength(30)]],
    studentName: ['', [Validators.required, Validators.maxLength(100)]],
    departmentName: ['', [Validators.required, Validators.maxLength(100)]],
    currentYear: [1, [Validators.required, Validators.min(1), Validators.max(4)]],
    semester: [1, [Validators.required, Validators.min(1), Validators.max(8)]],
    section: ['', [Validators.maxLength(10)]],
    email: ['', [Validators.email, Validators.maxLength(100)]]
  });

  readonly bulkForm = this.fb.group({
    rows: this.fb.array([this.createBulkRowGroup()])
  });

  get bulkRows(): FormArray {
    return this.bulkForm.get('rows') as FormArray;
  }

  ngOnInit(): void {
    this.loadStudents();
  }

  loadStudents(): void {
    this.loading.set(true);
    this.studentService.getAll().subscribe({
      next: (list) => {
        this.students.set(list);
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
    this.studentForm.reset({
      registerNumber: '',
      studentName: '',
      departmentName: '',
      currentYear: 1,
      semester: 1,
      section: '',
      email: ''
    });
    this.formModalOpen.set(true);
  }

  openEditModal(student: InternalStudent): void {
    this.editingId.set(student.id);
    this.formError.set(null);
    this.studentForm.reset({
      registerNumber: student.registerNumber,
      studentName: student.studentName,
      departmentName: student.departmentName,
      currentYear: student.currentYear,
      semester: student.semester,
      section: student.section ?? '',
      email: student.email ?? ''
    });
    this.formModalOpen.set(true);
  }

  closeFormModal(): void {
    this.formModalOpen.set(false);
  }

  isInvalid(controlName: string): boolean {
    const ctrl = this.studentForm.get(controlName);
    return Boolean(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  submitForm(): void {
    if (this.studentForm.invalid) {
      this.studentForm.markAllAsTouched();
      return;
    }

    const raw = this.studentForm.getRawValue();
    const payload: CreateStudentRequest = {
      registerNumber: raw.registerNumber.trim(),
      studentName: raw.studentName.trim(),
      departmentName: raw.departmentName.trim(),
      currentYear: Number(raw.currentYear),
      semester: Number(raw.semester),
      section: raw.section.trim() || null,
      email: raw.email.trim() || null
    };

    this.submitting.set(true);
    this.formError.set(null);

    const id = this.editingId();
    const req$ = id ? this.studentService.update(id, payload) : this.studentService.create(payload);

    req$.subscribe({
      next: () => {
        this.submitting.set(false);
        this.formModalOpen.set(false);
        this.notify.success(id ? 'Student updated successfully.' : 'Student created successfully.');
        this.loadStudents();
      },
      error: (err) => {
        this.submitting.set(false);
        this.formError.set(extractApiErrorMessage(err));
      }
    });
  }

  viewStudent(id: number): void {
    this.studentService.getById(id).subscribe({
      next: (student) => this.selectedStudent.set(student)
    });
  }

  async toggleStatus(student: InternalStudent): Promise<void> {
    const action = student.active ? 'Deactivate' : 'Activate';
    const confirmed = await this.confirm.confirm({
      title: `${action} Student`,
      message: `Are you sure you want to ${action.toLowerCase()} ${student.studentName} (${student.registerNumber})?${
        student.active ? ' Inactive students cannot receive internal marks.' : ''
      }`,
      confirmText: action,
      variant: student.active ? 'danger' : 'primary'
    });

    if (!confirmed) return;

    const req$ = student.active
      ? this.studentService.deactivate(student.id)
      : this.studentService.activate(student.id);

    req$.subscribe({
      next: () => {
        this.notify.success(`Student ${action.toLowerCase()}d successfully.`);
        this.loadStudents();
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
      this.bulkError.set('Please complete all required fields (*) in every row.');
      return;
    }

    const payload: CreateStudentRequest[] = this.bulkRows.controls.map((ctrl) => {
      const v = ctrl.value;
      return {
        registerNumber: String(v.registerNumber).trim(),
        studentName: String(v.studentName).trim(),
        departmentName: String(v.departmentName).trim(),
        currentYear: Number(v.currentYear),
        semester: Number(v.semester),
        section: v.section ? String(v.section).trim() : null,
        email: v.email ? String(v.email).trim() : null
      };
    });

    this.submitting.set(true);
    this.bulkError.set(null);

    this.studentService.createBulk(payload).subscribe({
      next: (created) => {
        this.submitting.set(false);
        this.bulkModalOpen.set(false);
        this.notify.success(`Successfully imported ${created.length} student(s).`);
        this.loadStudents();
      },
      error: (err) => {
        this.submitting.set(false);
        this.bulkError.set(extractApiErrorMessage(err));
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
    return this.fb.nonNullable.group({
      registerNumber: ['', [Validators.required, Validators.maxLength(30)]],
      studentName: ['', [Validators.required, Validators.maxLength(100)]],
      departmentName: ['Computer Science', [Validators.required, Validators.maxLength(100)]],
      currentYear: [1, [Validators.required, Validators.min(1), Validators.max(4)]],
      semester: [1, [Validators.required, Validators.min(1), Validators.max(8)]],
      section: ['A', [Validators.maxLength(10)]],
      email: ['', [Validators.email, Validators.maxLength(100)]]
    });
  }
}
