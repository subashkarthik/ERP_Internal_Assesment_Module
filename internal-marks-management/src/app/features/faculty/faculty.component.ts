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
import { FacultyService } from '../../core/services/faculty.service';
import { GuideService } from '../../core/services/guide.service';
import { NotificationService } from '../../core/services/notification.service';
import { PaginationComponent } from '../../shared/components/pagination.component';
import {
  COMMON_DEPARTMENTS,
  CreateFacultyRequest,
  InternalFaculty
} from '../../shared/models/erp.models';

@Component({
  selector: 'app-faculty',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, DatePipe, PaginationComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Faculty Management</h1>
        <p class="page-subtitle">
          Create, view, update, and activate or deactivate faculty members across departments.
        </p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-secondary" (click)="openBulkModal()">Bulk Create</button>
        <button type="button" class="btn btn-primary" (click)="openCreateModal()">+ Add Faculty</button>
      </div>
    </div>

    @if (guideService.showGuides()) {
      <div class="guide-banner">
        <div class="guide-banner-left">
          <div class="guide-icon">i</div>
          <div>
            <strong>How Faculty works:</strong> Faculty members enter and audit student internal marks. Make sure a faculty member is <strong>Active</strong> before assigning subjects or entering marks.
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" (click)="guideService.toggleGuides()">Dismiss</button>
      </div>
    }

    <div class="mini-kpi-grid">
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Total Faculty</div>
          <div class="mini-kpi-val">{{ faculties().length }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--accent-primary);"></span>
      </div>
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Active Faculty</div>
          <div class="mini-kpi-val">{{ activeCount() }}</div>
        </div>
        <span class="mini-kpi-dot" style="background: var(--success);"></span>
      </div>
      <div class="mini-kpi-card">
        <div>
          <div class="mini-kpi-label">Inactive Faculty</div>
          <div class="mini-kpi-val">{{ faculties().length - activeCount() }}</div>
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
            All <span class="pill-tab-count">{{ faculties().length }}</span>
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
            Inactive <span class="pill-tab-count">{{ faculties().length - activeCount() }}</span>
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
            placeholder="Search employee no., name, designation, email..."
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

        <button type="button" class="btn btn-secondary btn-sm" (click)="loadFaculties()">Refresh</button>
      </div>

      @if (loading()) {
        <div class="loading-state">
          <span class="spinner"></span>
          <span>Loading faculty records...</span>
        </div>
      } @else if (filteredFaculties().length === 0) {
        <div class="empty-state">
          <div class="empty-state-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
            </svg>
          </div>
          <div class="cell-primary">No faculty members found</div>
          <p class="cell-secondary">Try clearing filters or create a new faculty record.</p>
        </div>
      } @else {
        <div class="table-responsive">
          <table class="erp-table">
            <thead>
              <tr>
                <th>Employee No.</th>
                <th>Faculty Member</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Phone</th>
                <th>Status</th>
                <th style="text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (fac of pagedFaculties(); track fac.id) {
                <tr>
                  <td><span class="mono-code">{{ fac.employeeNumber }}</span></td>
                  <td>
                    <div class="entity-cell">
                      <div class="avatar-badge avatar-fac">{{ initials(fac.facultyName) }}</div>
                      <div>
                        <div class="cell-primary">{{ fac.facultyName }}</div>
                        <div class="cell-secondary">{{ fac.email }}</div>
                      </div>
                    </div>
                  </td>
                  <td>{{ fac.departmentName }}</td>
                  <td>{{ fac.designation || '—' }}</td>
                  <td>{{ fac.phoneNumber || '—' }}</td>
                  <td>
                    <span class="badge" [class.badge-success]="fac.active" [class.badge-danger]="!fac.active">
                      <span class="badge-dot"></span>
                      {{ fac.active ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="btn btn-secondary btn-sm" (click)="viewFaculty(fac.id)">
                        Details
                      </button>
                      <button type="button" class="btn btn-secondary btn-sm" (click)="openEditModal(fac)">
                        Edit
                      </button>
                      @if (fac.active) {
                        <button type="button" class="btn btn-danger btn-sm" (click)="toggleStatus(fac)">
                          Deactivate
                        </button>
                      } @else {
                        <button type="button" class="btn btn-success btn-sm" (click)="toggleStatus(fac)">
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
          [totalItems]="filteredFaculties().length"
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
            <h3 class="modal-title">{{ editingId() ? 'Update Faculty' : 'Create Faculty' }}</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="formModalOpen.set(false)">
              &times;
            </button>
          </div>
          <form [formGroup]="facultyForm" (ngSubmit)="submitForm()">
            <div class="modal-body">
              @if (formError()) {
                <div class="alert-banner alert-danger">{{ formError() }}</div>
              }

              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Employee Number <span class="required">*</span></label>
                  <input
                    type="text"
                    class="form-control"
                    formControlName="employeeNumber"
                    placeholder="e.g. FAC012"
                    [class.is-invalid]="isInvalid('employeeNumber')"
                  />
                  @if (isInvalid('employeeNumber')) {
                    <span class="field-error">Employee number is required (max 30 chars).</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label">Faculty Name <span class="required">*</span></label>
                  <input
                    type="text"
                    class="form-control"
                    formControlName="facultyName"
                    placeholder="Full name"
                    [class.is-invalid]="isInvalid('facultyName')"
                  />
                  @if (isInvalid('facultyName')) {
                    <span class="field-error">Faculty name is required (max 100 chars).</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label">Department Name <span class="required">*</span></label>
                  <input
                    type="text"
                    list="faculty-dept-list"
                    class="form-control"
                    formControlName="departmentName"
                    placeholder="e.g. Computer Science"
                    [class.is-invalid]="isInvalid('departmentName')"
                  />
                  <datalist id="faculty-dept-list">
                    @for (d of commonDepartments; track d) {
                      <option [value]="d"></option>
                    }
                  </datalist>
                  @if (isInvalid('departmentName')) {
                    <span class="field-error">Department name is required.</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label">Designation</label>
                  <input
                    type="text"
                    class="form-control"
                    formControlName="designation"
                    placeholder="e.g. Assistant Professor"
                  />
                </div>

                <div class="form-group">
                  <label class="form-label">Email <span class="required">*</span></label>
                  <input
                    type="email"
                    class="form-control"
                    formControlName="email"
                    placeholder="faculty@college.edu"
                    [class.is-invalid]="isInvalid('email')"
                  />
                  @if (isInvalid('email')) {
                    <span class="field-error">A valid email address is required.</span>
                  }
                </div>

                <div class="form-group">
                  <label class="form-label">Phone Number</label>
                  <input
                    type="text"
                    class="form-control"
                    formControlName="phoneNumber"
                    placeholder="e.g. 9876543210"
                    [class.is-invalid]="isInvalid('phoneNumber')"
                  />
                  @if (isInvalid('phoneNumber')) {
                    <span class="field-error">Phone must be 7–15 chars (digits, +, -, space).</span>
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
                {{ editingId() ? 'Save Changes' : 'Create Faculty' }}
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
            <h3 class="modal-title">Bulk Create Faculty</h3>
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
                <span class="field-hint">Add multiple faculty records and submit together.</span>
                <button type="button" class="btn btn-secondary btn-sm" (click)="addBulkRow()">+ Add Row</button>
              </div>
              <div formArrayName="rows" class="bulk-rows">
                @for (row of bulkRows.controls; track $index) {
                  <div [formGroupName]="$index" class="bulk-row-card">
                    <div class="bulk-row-grid">
                      <input class="form-control" formControlName="employeeNumber" placeholder="Emp No *" />
                      <input class="form-control" formControlName="facultyName" placeholder="Name *" />
                      <input class="form-control" formControlName="departmentName" placeholder="Department *" />
                      <input class="form-control" formControlName="designation" placeholder="Designation" />
                      <input class="form-control" formControlName="email" placeholder="Email *" />
                      <input class="form-control" formControlName="phoneNumber" placeholder="Phone" />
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
                Create {{ bulkRows.length }} Faculty
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Slide-Over Detail Drawer -->
    @if (selectedFaculty(); as f) {
      <div class="drawer-backdrop" (click)="selectedFaculty.set(null)">
        <div class="drawer-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div class="entity-cell">
              <div class="avatar-badge avatar-fac">{{ initials(f.facultyName) }}</div>
              <div>
                <h3 class="modal-title">{{ f.facultyName }}</h3>
                <div class="cell-secondary">{{ f.employeeNumber }}</div>
              </div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" (click)="selectedFaculty.set(null)">
              &times;
            </button>
          </div>
          <div class="drawer-body">
            <div class="detail-grid">
              <div class="detail-item">
                <div class="detail-label">Faculty ID</div>
                <div class="detail-value">#{{ f.id }}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Status</div>
                <div class="detail-value">
                  <span class="badge" [class.badge-success]="f.active" [class.badge-danger]="!f.active">
                    <span class="badge-dot"></span>
                    {{ f.active ? 'Active' : 'Inactive' }}
                  </span>
                </div>
              </div>
              <div class="detail-item full-span">
                <div class="detail-label">Department</div>
                <div class="detail-value">{{ f.departmentName }}</div>
              </div>
              <div class="detail-item full-span">
                <div class="detail-label">Designation</div>
                <div class="detail-value">{{ f.designation || '—' }}</div>
              </div>
              <div class="detail-item full-span">
                <div class="detail-label">Email</div>
                <div class="detail-value">{{ f.email }}</div>
              </div>
              <div class="detail-item full-span">
                <div class="detail-label">Phone Number</div>
                <div class="detail-value">{{ f.phoneNumber || '—' }}</div>
              </div>
              <div class="detail-item full-span">
                <div class="detail-label">Created At</div>
                <div class="detail-value">{{ f.createdAt | date: 'medium' }}</div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button
              type="button"
              class="btn btn-secondary"
              (click)="openEditModal(f); selectedFaculty.set(null)"
            >
              Edit Faculty
            </button>
            <button type="button" class="btn btn-primary" (click)="selectedFaculty.set(null)">Done</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .avatar-fac {
        background: var(--info-soft);
        color: var(--info);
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
export class FacultyComponent implements OnInit {
  private readonly facultyService = inject(FacultyService);
  private readonly fb = inject(FormBuilder);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmDialogService);
  readonly guideService = inject(GuideService);

  readonly commonDepartments = COMMON_DEPARTMENTS;

  readonly faculties = signal<InternalFaculty[]>([]);
  readonly loading = signal(false);
  readonly submitting = signal(false);

  readonly searchTerm = signal('');
  readonly departmentFilter = signal('');
  readonly statusFilter = signal<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);

  readonly formModalOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly formError = signal<string | null>(null);

  readonly bulkModalOpen = signal(false);
  readonly bulkError = signal<string | null>(null);

  readonly selectedFaculty = signal<InternalFaculty | null>(null);

  readonly activeCount = computed(() => this.faculties().filter((f) => f.active).length);

  readonly departments = computed(() =>
    Array.from(new Set(this.faculties().map((f) => f.departmentName))).sort()
  );

  readonly filteredFaculties = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    const dept = this.departmentFilter();
    const status = this.statusFilter();

    return this.faculties().filter((f) => {
      if (dept && f.departmentName !== dept) return false;
      if (status === 'ACTIVE' && !f.active) return false;
      if (status === 'INACTIVE' && f.active) return false;
      if (q) {
        const hay = `${f.employeeNumber} ${f.facultyName} ${f.departmentName} ${f.designation ?? ''} ${f.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly pagedFaculties = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredFaculties().slice(start, start + this.pageSize());
  });

  readonly facultyForm = this.fb.nonNullable.group({
    employeeNumber: ['', [Validators.required, Validators.maxLength(30)]],
    facultyName: ['', [Validators.required, Validators.maxLength(100)]],
    departmentName: ['', [Validators.required, Validators.maxLength(100)]],
    designation: ['', [Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    phoneNumber: ['', [Validators.pattern(/^[0-9+\- ]{7,15}$/)]]
  });

  readonly bulkForm = this.fb.group({
    rows: this.fb.array([this.createBulkRowGroup()])
  });

  get bulkRows(): FormArray {
    return this.bulkForm.get('rows') as FormArray;
  }

  ngOnInit(): void {
    this.loadFaculties();
  }

  loadFaculties(): void {
    this.loading.set(true);
    this.facultyService.getAll().subscribe({
      next: (list) => {
        this.faculties.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.currentPage.set(1);
  }

  onFilterChange(type: 'dept' | 'status', value: string): void {
    if (type === 'dept') this.departmentFilter.set(value);
    if (type === 'status') this.statusFilter.set(value as 'ALL' | 'ACTIVE' | 'INACTIVE');
    this.currentPage.set(1);
  }

  openCreateModal(): void {
    this.editingId.set(null);
    this.formError.set(null);
    this.facultyForm.reset({
      employeeNumber: '',
      facultyName: '',
      departmentName: '',
      designation: '',
      email: '',
      phoneNumber: ''
    });
    this.formModalOpen.set(true);
  }

  openEditModal(fac: InternalFaculty): void {
    this.editingId.set(fac.id);
    this.formError.set(null);
    this.facultyForm.reset({
      employeeNumber: fac.employeeNumber,
      facultyName: fac.facultyName,
      departmentName: fac.departmentName,
      designation: fac.designation ?? '',
      email: fac.email,
      phoneNumber: fac.phoneNumber ?? ''
    });
    this.formModalOpen.set(true);
  }

  isInvalid(controlName: string): boolean {
    const ctrl = this.facultyForm.get(controlName);
    return Boolean(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  submitForm(): void {
    if (this.facultyForm.invalid) {
      this.facultyForm.markAllAsTouched();
      return;
    }

    const raw = this.facultyForm.getRawValue();
    const payload: CreateFacultyRequest = {
      employeeNumber: raw.employeeNumber.trim(),
      facultyName: raw.facultyName.trim(),
      departmentName: raw.departmentName.trim(),
      designation: raw.designation.trim() || null,
      email: raw.email.trim(),
      phoneNumber: raw.phoneNumber.trim() || null
    };

    this.submitting.set(true);
    this.formError.set(null);

    const id = this.editingId();
    const req$ = id ? this.facultyService.update(id, payload) : this.facultyService.create(payload);

    req$.subscribe({
      next: () => {
        this.submitting.set(false);
        this.formModalOpen.set(false);
        this.notify.success(id ? 'Faculty updated successfully.' : 'Faculty created successfully.');
        this.loadFaculties();
      },
      error: (err) => {
        this.submitting.set(false);
        this.formError.set(extractApiErrorMessage(err));
      }
    });
  }

  viewFaculty(id: number): void {
    this.facultyService.getById(id).subscribe({
      next: (fac) => this.selectedFaculty.set(fac)
    });
  }

  async toggleStatus(fac: InternalFaculty): Promise<void> {
    const action = fac.active ? 'Deactivate' : 'Activate';
    const confirmed = await this.confirm.confirm({
      title: `${action} Faculty`,
      message: `Are you sure you want to ${action.toLowerCase()} ${fac.facultyName} (${fac.employeeNumber})?`,
      confirmText: action,
      variant: fac.active ? 'danger' : 'primary'
    });

    if (!confirmed) return;

    const req$ = fac.active
      ? this.facultyService.deactivate(fac.id)
      : this.facultyService.activate(fac.id);

    req$.subscribe({
      next: () => {
        this.notify.success(`Faculty ${action.toLowerCase()}d successfully.`);
        this.loadFaculties();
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
      this.bulkError.set('Please fix invalid or missing required fields in the rows.');
      return;
    }

    const payload: CreateFacultyRequest[] = this.bulkRows.controls.map((ctrl) => {
      const v = ctrl.value;
      return {
        employeeNumber: String(v.employeeNumber).trim(),
        facultyName: String(v.facultyName).trim(),
        departmentName: String(v.departmentName).trim(),
        designation: v.designation ? String(v.designation).trim() : null,
        email: String(v.email).trim(),
        phoneNumber: v.phoneNumber ? String(v.phoneNumber).trim() : null
      };
    });

    this.submitting.set(true);
    this.bulkError.set(null);

    this.facultyService.createBulk(payload).subscribe({
      next: (created) => {
        this.submitting.set(false);
        this.bulkModalOpen.set(false);
        this.notify.success(`Created ${created.length} faculty record(s).`);
        this.loadFaculties();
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
      employeeNumber: ['', [Validators.required, Validators.maxLength(30)]],
      facultyName: ['', [Validators.required, Validators.maxLength(100)]],
      departmentName: ['Computer Science', [Validators.required, Validators.maxLength(100)]],
      designation: ['Assistant Professor', [Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
      phoneNumber: ['', [Validators.pattern(/^[0-9+\- ]{7,15}$/)]]
    });
  }
}
