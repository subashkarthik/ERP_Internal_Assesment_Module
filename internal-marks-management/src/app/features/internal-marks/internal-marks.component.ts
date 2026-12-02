import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { extractApiErrorMessage } from '../../core/interceptors/http-error.interceptor';
import { AssessmentService } from '../../core/services/assessment.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { FacultyService } from '../../core/services/faculty.service';
import { GuideService } from '../../core/services/guide.service';
import { InternalMarkService } from '../../core/services/internal-mark.service';
import { NotificationService } from '../../core/services/notification.service';
import { StudentService } from '../../core/services/student.service';
import { SubjectService } from '../../core/services/subject.service';
import { PaginationComponent } from '../../shared/components/pagination.component';
import {
  ACADEMIC_YEAR_OPTIONS,
  AttendanceStatus,
  CreateInternalMarkRequest,
  InternalAssessment,
  InternalFaculty,
  InternalMark,
  InternalMarkAuditResponse,
  InternalStudent,
  InternalSubject,
  SEMESTER_OPTIONS,
  UpdateInternalMarkRequest
} from '../../shared/models/erp.models';

interface BulkEntryRow {
  selected: boolean;
  student: InternalStudent;
  attendanceStatus: AttendanceStatus;
  marksObtained: number | null;
  remarks: string;
}

@Component({
  selector: 'app-internal-marks',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, DatePipe, PaginationComponent],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Internal Marks Management</h1>
        <p class="page-subtitle">
          Guided marks workflow: select academic context, enter single or bulk marks, edit with audit trail, submit &amp; lock.
        </p>
      </div>
      <div class="page-actions">
        <div class="pill-tabs">
          <button
            type="button"
            class="pill-tab"
            [class.active]="activeTab() === 'workflow'"
            (click)="activeTab.set('workflow')"
          >
            Assessment Workflow
          </button>
          <button
            type="button"
            class="pill-tab"
            [class.active]="activeTab() === 'explorer'"
            (click)="activeTab.set('explorer')"
          >
            All Marks Explorer <span class="pill-tab-count">{{ allMarks().length }}</span>
          </button>
        </div>
        <button type="button" class="btn btn-secondary" (click)="loadAllData()">Refresh</button>
      </div>
    </div>

    @if (guideService.showGuides()) {
      <div class="guide-banner">
        <div class="guide-banner-left">
          <div class="guide-icon">3</div>
          <div>
            <strong>How to enter marks easily:</strong> Pick an Assessment &amp; Acting Faculty below. Mark students as <strong>PRESENT</strong> (with score) or <strong>ABSENT</strong> (score auto-disabled), save single or bulk rows, then click <strong>Submit &rarr; Lock</strong> when finished.
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" (click)="guideService.toggleGuides()">Dismiss</button>
      </div>
    }

    @if (loading()) {
      <div class="erp-card loading-state">
        <span class="spinner"></span>
        <span>Loading assessments, students, faculty, and marks...</span>
      </div>
    } @else if (activeTab() === 'workflow') {
      <!-- Visual Workflow Stepper -->
      @if (selectedAssessment(); as current) {
        <div class="erp-card stepper-card">
          <div class="stepper-row">
            <div class="wf-step done">
              <span class="wf-dot">1</span>
              <span>Select Exam</span>
            </div>
            <div class="wf-line done"></div>
            <div class="wf-step" [class.done]="assessmentMarks().length > 0" [class.current]="current.status === 'DRAFT'">
              <span class="wf-dot">2</span>
              <span>Enter / Edit Marks</span>
            </div>
            <div class="wf-line" [class.done]="current.status === 'SUBMITTED' || current.status === 'LOCKED'"></div>
            <div class="wf-step" [class.done]="current.status === 'SUBMITTED' || current.status === 'LOCKED'" [class.current]="current.status === 'SUBMITTED'">
              <span class="wf-dot">3</span>
              <span>Submit Exam</span>
            </div>
            <div class="wf-line" [class.done]="current.status === 'LOCKED'"></div>
            <div class="wf-step" [class.done]="current.status === 'LOCKED'">
              <span class="wf-dot">4</span>
              <span>Lock Final</span>
            </div>
          </div>
        </div>
      }

      <!-- Context Selectors -->
      <div class="erp-card context-card">
        <div class="erp-card-header">
          <div>
            <h3>1. Select Assessment Context</h3>
            <p class="cell-secondary">
              Narrow down by Academic Year, Semester, and Subject, or pick an Assessment directly.
            </p>
          </div>
          @if (selectedAssessment(); as a) {
            <div class="assessment-actions">
              <span
                class="badge"
                [class.badge-warning]="a.status === 'DRAFT'"
                [class.badge-info]="a.status === 'SUBMITTED'"
                [class.badge-success]="a.status === 'LOCKED'"
              >
                <span class="badge-dot"></span>
                Status: {{ a.status }}
              </span>
              @if (a.status === 'DRAFT') {
                <button type="button" class="btn btn-success btn-sm" (click)="submitSelectedAssessment(a)">
                  Submit Assessment
                </button>
              }
              @if (a.status === 'SUBMITTED') {
                <button type="button" class="btn btn-warning btn-sm" (click)="lockSelectedAssessment(a)">
                  Lock Assessment
                </button>
              }
              @if (a.status === 'LOCKED') {
                <button type="button" class="btn btn-danger btn-sm" (click)="unlockSelectedAssessment(a)">
                  Unlock Assessment
                </button>
              }
            </div>
          }
        </div>
        <div class="erp-card-body">
          <div class="context-grid">
            <div class="form-group">
              <label class="form-label">Academic Year</label>
              <select
                class="form-select"
                [ngModel]="selectedAcademicYearId()"
                (ngModelChange)="onContextChange('ay', $event)"
              >
                <option value="">All Academic Years</option>
                @for (ay of academicYearOptions; track ay.id) {
                  <option [value]="ay.id">{{ ay.label }}</option>
                }
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Semester</label>
              <select
                class="form-select"
                [ngModel]="selectedSemesterId()"
                (ngModelChange)="onContextChange('sem', $event)"
              >
                <option value="">All Semesters</option>
                @for (sem of semesterOptions; track sem) {
                  <option [value]="sem">Semester {{ sem }}</option>
                }
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Subject</label>
              <select
                class="form-select"
                [ngModel]="selectedSubjectId()"
                (ngModelChange)="onContextChange('sub', $event)"
              >
                <option value="">All Subjects</option>
                @for (s of subjectsForFilter(); track s.id) {
                  <option [value]="s.id">{{ s.subjectCode }} - {{ s.subjectName }}</option>
                }
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Assessment <span class="required">*</span></label>
              <select
                class="form-select"
                [ngModel]="selectedAssessmentId()"
                (ngModelChange)="onSelectAssessment($event)"
              >
                <option [ngValue]="null">-- Select Assessment --</option>
                @for (a of filteredAssessments(); track a.id) {
                  <option [ngValue]="a.id">
                    #{{ a.id }} · {{ a.assessmentName }} ({{ subjectShort(a.subjectId) }} · {{ a.status }})
                  </option>
                }
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Acting Faculty (Entered By) <span class="required">*</span></label>
              <select
                class="form-select"
                [ngModel]="actingFacultyId()"
                (ngModelChange)="actingFacultyId.set($event ? +$event : null)"
              >
                <option [ngValue]="null">-- Select Active Faculty --</option>
                @for (f of activeFaculties(); track f.id) {
                  <option [ngValue]="f.id">{{ f.facultyName }} ({{ f.employeeNumber }})</option>
                }
              </select>
            </div>
          </div>

          @if (selectedAssessment(); as a) {
            <div class="mini-kpi-grid" style="margin-top: 1.15rem; margin-bottom: 0;">
              <div class="mini-kpi-card">
                <div>
                  <div class="mini-kpi-label">Recorded Scripts</div>
                  <div class="mini-kpi-val">{{ assessmentMarks().length }}</div>
                </div>
                <span class="mini-kpi-dot" style="background: var(--accent-primary);"></span>
              </div>
              <div class="mini-kpi-card">
                <div>
                  <div class="mini-kpi-label">Max Marks</div>
                  <div class="mini-kpi-val">{{ a.maxMarks }}</div>
                </div>
                <span class="mini-kpi-dot" style="background: var(--info);"></span>
              </div>
              <div class="mini-kpi-card">
                <div>
                  <div class="mini-kpi-label">Average Score</div>
                  <div class="mini-kpi-val">{{ assessmentAvgMarks() }}</div>
                </div>
                <span class="mini-kpi-dot" style="background: var(--success);"></span>
              </div>
              <div class="mini-kpi-card">
                <div>
                  <div class="mini-kpi-label">Absent Students</div>
                  <div class="mini-kpi-val">{{ assessmentAbsentCount() }}</div>
                </div>
                <span class="mini-kpi-dot" style="background: var(--danger);"></span>
              </div>
            </div>

            @if (a.status !== 'DRAFT') {
              <div class="alert-banner alert-warning" style="margin-top: 1rem; margin-bottom: 0;">
                This assessment is <strong>{{ a.status }}</strong>. Marks cannot be added or modified unless status is <strong>DRAFT</strong>.
              </div>
            }
          }
        </div>
      </div>

      @if (selectedAssessment(); as currentAssessment) {
        <!-- Recorded Marks Table for Selected Assessment -->
        <div class="erp-card" style="margin-top: 1.25rem;">
          <div class="erp-card-header">
            <div>
              <h3>2. Recorded Marks ({{ assessmentMarks().length }})</h3>
              <p class="cell-secondary">
                Students with saved marks for {{ currentAssessment.assessmentName }}
              </p>
            </div>
            <div class="page-actions">
              <button
                type="button"
                class="btn btn-primary btn-sm"
                [disabled]="currentAssessment.status !== 'DRAFT'"
                (click)="openSingleCreateModal()"
              >
                + Enter Single Mark
              </button>
            </div>
          </div>

          @if (assessmentMarks().length === 0) {
            <div class="empty-state">
              <div class="cell-primary">No marks recorded yet for this assessment</div>
              <p class="cell-secondary">Use Single Entry or the Bulk Marks Sheet below to add marks.</p>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="erp-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Attendance</th>
                    <th>Score &amp; Performance</th>
                    <th>Remarks</th>
                    <th>Entered By</th>
                    <th>Updated</th>
                    <th style="text-align: right;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (m of assessmentMarks(); track m.id) {
                    <tr>
                      <td>
                        <div class="entity-cell">
                          <div class="avatar-badge avatar-stu">{{ initials(studentName(m.studentId)) }}</div>
                          <div>
                            <div class="cell-primary">{{ studentName(m.studentId) }}</div>
                            <div class="cell-secondary">{{ studentMeta(m.studentId) }}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span
                          class="badge"
                          [class.badge-success]="m.attendanceStatus === 'PRESENT'"
                          [class.badge-danger]="m.attendanceStatus === 'ABSENT'"
                        >
                          <span class="badge-dot"></span>
                          {{ m.attendanceStatus }}
                        </span>
                      </td>
                      <td>
                        @if (m.attendanceStatus === 'ABSENT') {
                          <span class="cell-secondary">Absent (No score)</span>
                        } @else {
                          <div class="score-cell">
                            <div class="score-top">
                              <strong>{{ m.marksObtained }}</strong>
                              <span class="cell-secondary">/ {{ currentAssessment.maxMarks }} ({{ scorePercent(m.marksObtained, currentAssessment.maxMarks) }}%)</span>
                            </div>
                            <div class="score-track">
                              <div
                                class="score-fill"
                                [class.score-high]="scorePercent(m.marksObtained, currentAssessment.maxMarks) >= 75"
                                [class.score-mid]="scorePercent(m.marksObtained, currentAssessment.maxMarks) >= 40 && scorePercent(m.marksObtained, currentAssessment.maxMarks) < 75"
                                [class.score-low]="scorePercent(m.marksObtained, currentAssessment.maxMarks) < 40"
                                [style.width.%]="scorePercent(m.marksObtained, currentAssessment.maxMarks)"
                              ></div>
                            </div>
                          </div>
                        }
                      </td>
                      <td>{{ m.remarks || '—' }}</td>
                      <td>{{ facultyName(m.enteredBy) }}</td>
                      <td>{{ (m.updatedAt || m.createdAt) | date: 'dd MMM, HH:mm' }}</td>
                      <td>
                        <div class="row-actions">
                          <button
                            type="button"
                            class="btn btn-secondary btn-sm"
                            [disabled]="currentAssessment.status !== 'DRAFT'"
                            [title]="currentAssessment.status !== 'DRAFT' ? 'Only DRAFT assessments allow mark updates' : 'Update mark'"
                            (click)="openEditModal(m)"
                          >
                            Edit
                          </button>
                          <button type="button" class="btn btn-secondary btn-sm" (click)="openAuditModal(m)">
                            Audit
                          </button>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <!-- Bulk Marks Entry Sheet for Unmarked Active Students -->
        @if (currentAssessment.status === 'DRAFT') {
          <div class="erp-card" style="margin-top: 1.25rem;">
            <div class="erp-card-header">
              <div>
                <h3>3. Bulk Marks Entry Sheet</h3>
                <p class="cell-secondary">
                  Active students without marks for this assessment ({{ bulkSheetRows().length }} available)
                </p>
              </div>
              <div class="page-actions">
                <label class="checkbox-inline">
                  <input
                    type="checkbox"
                    [ngModel]="showAllSemestersInBulk()"
                    (ngModelChange)="toggleShowAllSemestersInBulk($event)"
                  />
                  <span>Show all active students (ignore semester filter)</span>
                </label>
                <button
                  type="button"
                  class="btn btn-primary"
                  [disabled]="submitting() || selectedBulkCount() === 0"
                  (click)="submitBulkSheet()"
                >
                  @if (submitting()) {
                    <span class="spinner"></span>
                  }
                  Submit Selected ({{ selectedBulkCount() }})
                </button>
              </div>
            </div>

            @if (bulkSheetError()) {
              <div class="erp-card-body" style="padding-bottom: 0;">
                <div class="alert-banner alert-danger">{{ bulkSheetError() }}</div>
              </div>
            }

            @if (bulkSheetRows().length === 0) {
              <div class="empty-state">
                <div class="cell-primary">All eligible active students already have marks recorded</div>
                <p class="cell-secondary">
                  Toggle "Show all active students" above if you want to enter marks for students in other semesters.
                </p>
              </div>
            } @else {
              <div class="table-responsive">
                <table class="erp-table">
                  <thead>
                    <tr>
                      <th style="width: 44px;">
                        <input
                          type="checkbox"
                          [checked]="allBulkSelected()"
                          (change)="toggleSelectAllBulk($any($event.target).checked)"
                        />
                      </th>
                      <th>Student</th>
                      <th>Sem / Sec</th>
                      <th>Attendance</th>
                      <th>Marks (0 – {{ currentAssessment.maxMarks }})</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of bulkSheetRows(); track row.student.id) {
                      <tr>
                        <td>
                          <input type="checkbox" [(ngModel)]="row.selected" />
                        </td>
                        <td>
                          <div class="cell-primary">{{ row.student.studentName }}</div>
                          <div class="cell-secondary">{{ row.student.registerNumber }} &middot; {{ row.student.departmentName }}</div>
                        </td>
                        <td>Sem {{ row.student.semester }} &middot; {{ row.student.section || '—' }}</td>
                        <td>
                          <select
                            class="form-select"
                            [(ngModel)]="row.attendanceStatus"
                            (ngModelChange)="onBulkAttendanceChange(row, $event)"
                          >
                            <option value="PRESENT">PRESENT</option>
                            <option value="ABSENT">ABSENT</option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            [max]="currentAssessment.maxMarks"
                            class="form-control"
                            [(ngModel)]="row.marksObtained"
                            [disabled]="row.attendanceStatus === 'ABSENT'"
                            [placeholder]="row.attendanceStatus === 'ABSENT' ? 'Absent (null)' : 'Marks'"
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            maxlength="255"
                            class="form-control"
                            [(ngModel)]="row.remarks"
                            placeholder="Optional remarks"
                          />
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        }
      }
    } @else {
      <!-- Tab 2: All Marks Explorer -->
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
              placeholder="Search student, register number, assessment, or remarks..."
              [ngModel]="explorerSearch()"
              (ngModelChange)="onExplorerSearch($event)"
            />
          </div>

          <select
            class="form-select form-select-inline"
            [ngModel]="explorerAssessmentFilter()"
            (ngModelChange)="onExplorerFilter('assess', $event)"
          >
            <option value="">All Assessments</option>
            @for (a of assessments(); track a.id) {
              <option [value]="a.id">#{{ a.id }} · {{ a.assessmentName }}</option>
            }
          </select>

          <select
            class="form-select form-select-inline"
            [ngModel]="explorerStudentFilter()"
            (ngModelChange)="onExplorerFilter('student', $event)"
          >
            <option value="">All Students</option>
            @for (st of students(); track st.id) {
              <option [value]="st.id">{{ st.registerNumber }} - {{ st.studentName }}</option>
            }
          </select>

          <select
            class="form-select form-select-inline"
            [ngModel]="explorerAttendanceFilter()"
            (ngModelChange)="onExplorerFilter('att', $event)"
          >
            <option value="">All Attendance</option>
            <option value="PRESENT">PRESENT</option>
            <option value="ABSENT">ABSENT</option>
          </select>
        </div>

        @if (filteredExplorerMarks().length === 0) {
          <div class="empty-state">
            <div class="cell-primary">No marks entries match the current filters</div>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="erp-table">
              <thead>
                <tr>
                  <th>Mark ID</th>
                  <th>Student</th>
                  <th>Assessment</th>
                  <th>Attendance</th>
                  <th>Marks</th>
                  <th>Assessment Status</th>
                  <th>Entered By</th>
                  <th style="text-align: right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (m of pagedExplorerMarks(); track m.id) {
                  <tr>
                    <td>#{{ m.id }}</td>
                    <td>
                      <div class="cell-primary">{{ studentName(m.studentId) }}</div>
                      <div class="cell-secondary">{{ studentMeta(m.studentId) }}</div>
                    </td>
                    <td>
                      <div class="cell-primary">{{ m.assessment.assessmentName }}</div>
                      <div class="cell-secondary">{{ subjectLabel(m.assessment.subjectId) }}</div>
                    </td>
                    <td>
                      <span
                        class="badge"
                        [class.badge-success]="m.attendanceStatus === 'PRESENT'"
                        [class.badge-danger]="m.attendanceStatus === 'ABSENT'"
                      >
                        <span class="badge-dot"></span>
                        {{ m.attendanceStatus }}
                      </span>
                    </td>
                    <td>
                      @if (m.attendanceStatus === 'ABSENT') {
                        <span class="cell-secondary">—</span>
                      } @else {
                        <strong>{{ m.marksObtained }}</strong>
                        <span class="cell-secondary">/ {{ m.assessment.maxMarks }}</span>
                      }
                    </td>
                    <td>
                      <span
                        class="badge"
                        [class.badge-warning]="m.assessment.status === 'DRAFT'"
                        [class.badge-info]="m.assessment.status === 'SUBMITTED'"
                        [class.badge-success]="m.assessment.status === 'LOCKED'"
                      >
                        {{ m.assessment.status }}
                      </span>
                    </td>
                    <td>{{ facultyName(m.enteredBy) }}</td>
                    <td>
                      <div class="row-actions">
                        <button
                          type="button"
                          class="btn btn-secondary btn-sm"
                          [disabled]="m.assessment.status !== 'DRAFT'"
                          (click)="openEditModal(m)"
                        >
                          Edit
                        </button>
                        <button type="button" class="btn btn-secondary btn-sm" (click)="openAuditModal(m)">
                          Audit
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <app-pagination
            [totalItems]="filteredExplorerMarks().length"
            [currentPage]="explorerPage()"
            [pageSize]="explorerPageSize()"
            (pageChange)="explorerPage.set($event)"
            (pageSizeChange)="explorerPageSize.set($event)"
          />
        }
      </div>
    }

    <!-- Single Create Mark Modal -->
    @if (singleModalOpen() && selectedAssessment(); as a) {
      <div class="modal-backdrop" (click)="singleModalOpen.set(false)">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3 class="modal-title">Enter Student Mark</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="singleModalOpen.set(false)">
              &times;
            </button>
          </div>
          <form [formGroup]="singleMarkForm" (ngSubmit)="submitSingleMark()">
            <div class="modal-body">
              @if (modalError()) {
                <div class="alert-banner alert-danger">{{ modalError() }}</div>
              }
              <div class="alert-banner alert-info">
                Assessment: <strong>{{ a.assessmentName }}</strong> (Max Marks: {{ a.maxMarks }})
              </div>

              <div class="form-grid">
                <div class="form-group full-width">
                  <label class="form-label">Active Student <span class="required">*</span></label>
                  <select class="form-select" formControlName="studentId">
                    <option [ngValue]="null">-- Select Student --</option>
                    @for (st of activeStudents(); track st.id) {
                      <option [ngValue]="st.id">
                        {{ st.registerNumber }} - {{ st.studentName }} (Sem {{ st.semester }})
                      </option>
                    }
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Attendance Status <span class="required">*</span></label>
                  <select
                    class="form-select"
                    formControlName="attendanceStatus"
                    (change)="onSingleAttendanceChange()"
                  >
                    <option value="PRESENT">PRESENT</option>
                    <option value="ABSENT">ABSENT</option>
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">
                    Marks Obtained (0 – {{ a.maxMarks }})
                    @if (singleMarkForm.get('attendanceStatus')?.value === 'PRESENT') {
                      <span class="required">*</span>
                    }
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    [max]="a.maxMarks"
                    class="form-control"
                    formControlName="marksObtained"
                    [placeholder]="
                      singleMarkForm.get('attendanceStatus')?.value === 'ABSENT'
                        ? 'Null for ABSENT'
                        : 'Enter marks'
                    "
                  />
                </div>

                <div class="form-group full-width">
                  <label class="form-label">Entered By (Faculty) <span class="required">*</span></label>
                  <select class="form-select" formControlName="enteredBy">
                    <option [ngValue]="null">-- Select Faculty --</option>
                    @for (f of activeFaculties(); track f.id) {
                      <option [ngValue]="f.id">{{ f.facultyName }} ({{ f.employeeNumber }})</option>
                    }
                  </select>
                </div>

                <div class="form-group full-width">
                  <label class="form-label">Remarks</label>
                  <input type="text" class="form-control" formControlName="remarks" placeholder="Optional remarks" />
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="singleModalOpen.set(false)">
                Cancel
              </button>
              <button type="submit" class="btn btn-primary" [disabled]="submitting()">
                @if (submitting()) {
                  <span class="spinner"></span>
                }
                Save Mark
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Edit Mark With Audit Modal -->
    @if (editingMark(); as m) {
      <div class="modal-backdrop" (click)="editingMark.set(null)">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3 class="modal-title">Update Marks &amp; Record Audit</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="editingMark.set(null)">
              &times;
            </button>
          </div>
          <form [formGroup]="editMarkForm" (ngSubmit)="submitEditMark()">
            <div class="modal-body">
              @if (modalError()) {
                <div class="alert-banner alert-danger">{{ modalError() }}</div>
              }
              <div class="alert-banner alert-info">
                Updating marks for <strong>{{ studentName(m.studentId) }}</strong> in
                <strong>{{ m.assessment.assessmentName }}</strong> (Max: {{ m.assessment.maxMarks }}).
              </div>

              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Attendance Status <span class="required">*</span></label>
                  <select
                    class="form-select"
                    formControlName="attendanceStatus"
                    (change)="onEditAttendanceChange()"
                  >
                    <option value="PRESENT">PRESENT</option>
                    <option value="ABSENT">ABSENT</option>
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Marks Obtained (0 – {{ m.assessment.maxMarks }})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    [max]="m.assessment.maxMarks"
                    class="form-control"
                    formControlName="marksObtained"
                  />
                </div>

                <div class="form-group full-width">
                  <label class="form-label">Modified By (Faculty) <span class="required">*</span></label>
                  <select class="form-select" formControlName="modifiedBy">
                    <option [ngValue]="null">-- Select Faculty --</option>
                    @for (f of activeFaculties(); track f.id) {
                      <option [ngValue]="f.id">{{ f.facultyName }} ({{ f.employeeNumber }})</option>
                    }
                  </select>
                </div>

                <div class="form-group full-width">
                  <label class="form-label">Modification Reason <span class="required">*</span></label>
                  <textarea
                    rows="2"
                    class="form-control"
                    formControlName="reason"
                    placeholder="Mandatory audit reason (e.g. Re-evaluation correction)"
                  ></textarea>
                </div>

                <div class="form-group full-width">
                  <label class="form-label">Remarks</label>
                  <input type="text" class="form-control" formControlName="remarks" placeholder="Updated remarks" />
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="editingMark.set(null)">
                Cancel
              </button>
              <button type="submit" class="btn btn-primary" [disabled]="submitting()">
                @if (submitting()) {
                  <span class="spinner"></span>
                }
                Update &amp; Audit
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Audit History Modal -->
    @if (auditTargetMark(); as target) {
      <div class="modal-backdrop" (click)="auditTargetMark.set(null)">
        <div class="modal-panel modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3 class="modal-title">Audit History · Mark #{{ target.id }}</h3>
            <button type="button" class="btn btn-ghost btn-sm" (click)="auditTargetMark.set(null)">
              &times;
            </button>
          </div>
          <div class="modal-body">
            <div class="alert-banner alert-info">
              Student: <strong>{{ studentName(target.studentId) }}</strong> &middot; Assessment:
              <strong>{{ target.assessment.assessmentName }}</strong>
            </div>

            @if (auditLoading()) {
              <div class="loading-state">
                <span class="spinner"></span>
                <span>Loading audit history...</span>
              </div>
            } @else if (auditLogs().length === 0) {
              <div class="empty-state">
                <div class="cell-primary">No modifications recorded for this mark entry</div>
                <p class="cell-secondary">Audit entries are created automatically when marks are updated.</p>
              </div>
            } @else {
              <div class="table-responsive">
                <table class="erp-table">
                  <thead>
                    <tr>
                      <th>Modified Date</th>
                      <th>Marks Change</th>
                      <th>Attendance Change</th>
                      <th>Modified By</th>
                      <th>Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (log of auditLogs(); track log.id) {
                      <tr>
                        <td>{{ log.modifiedAt | date: 'dd MMM yyyy, HH:mm:ss' }}</td>
                        <td>
                          <span class="mono-code">{{ log.oldMarks ?? '—' }}</span>
                          &rarr;
                          <span class="mono-code">{{ log.newMarks ?? '—' }}</span>
                        </td>
                        <td>
                          {{ log.oldAttendanceStatus || '—' }} &rarr; {{ log.newAttendanceStatus || '—' }}
                        </td>
                        <td>{{ facultyName(log.modifiedBy) }}</td>
                        <td>{{ log.reason }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="auditTargetMark.set(null)">
              Close
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .stepper-card {
        padding: 0.95rem 1.35rem;
        margin-bottom: 1.25rem;
      }

      .stepper-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        overflow-x: auto;
      }

      .wf-step {
        display: inline-flex;
        align-items: center;
        gap: 0.55rem;
        font-size: 0.82rem;
        font-weight: 600;
        color: var(--text-muted);
        white-space: nowrap;
      }

      .wf-step.done {
        color: var(--success);
      }

      .wf-step.current {
        color: var(--accent-primary);
      }

      .wf-dot {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: var(--bg-surface-elevated);
        border: 1px solid var(--border-subtle);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 0.75rem;
        font-weight: 700;
      }

      .wf-step.done .wf-dot {
        background: var(--success);
        border-color: transparent;
        color: #ffffff;
      }

      .wf-step.current .wf-dot {
        background: var(--accent-primary);
        border-color: transparent;
        color: #ffffff;
        box-shadow: var(--accent-glow);
      }

      .wf-line {
        flex: 1;
        min-width: 24px;
        height: 2px;
        background: var(--border-subtle);
      }

      .wf-line.done {
        background: var(--success);
      }

      .context-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
        gap: 0.9rem;
      }

      .assessment-actions {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        flex-wrap: wrap;
      }

      .avatar-stu {
        background: var(--accent-primary-soft);
        color: var(--accent-primary);
      }

      .score-cell {
        min-width: 140px;
      }

      .score-top {
        display: flex;
        align-items: baseline;
        gap: 0.35rem;
        margin-bottom: 0.32rem;
      }

      .score-track {
        height: 6px;
        border-radius: 999px;
        background: var(--bg-surface-elevated);
        overflow: hidden;
      }

      .score-fill {
        height: 100%;
        border-radius: 999px;
      }

      .score-high {
        background: var(--success);
      }
      .score-mid {
        background: var(--accent-primary);
      }
      .score-low {
        background: var(--danger);
      }

      .checkbox-inline {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        font-size: 0.82rem;
        color: var(--text-secondary);
        cursor: pointer;
      }
    `
  ]
})
export class InternalMarksComponent implements OnInit {
  private readonly markService = inject(InternalMarkService);
  private readonly assessmentService = inject(AssessmentService);
  private readonly studentService = inject(StudentService);
  private readonly facultyService = inject(FacultyService);
  private readonly subjectService = inject(SubjectService);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmDialogService);
  readonly guideService = inject(GuideService);

  readonly academicYearOptions = ACADEMIC_YEAR_OPTIONS;
  readonly semesterOptions = SEMESTER_OPTIONS;

  readonly activeTab = signal<'workflow' | 'explorer'>('workflow');
  readonly loading = signal(false);
  readonly submitting = signal(false);

  readonly assessments = signal<InternalAssessment[]>([]);
  readonly students = signal<InternalStudent[]>([]);
  readonly faculties = signal<InternalFaculty[]>([]);
  readonly subjects = signal<InternalSubject[]>([]);
  readonly allMarks = signal<InternalMark[]>([]);

  readonly selectedAcademicYearId = signal('');
  readonly selectedSemesterId = signal('');
  readonly selectedSubjectId = signal('');
  readonly selectedAssessmentId = signal<number | null>(null);
  readonly actingFacultyId = signal<number | null>(null);
  readonly showAllSemestersInBulk = signal(false);
  readonly bulkSheetRows = signal<BulkEntryRow[]>([]);
  readonly bulkSheetError = signal<string | null>(null);

  // Explorer filters
  readonly explorerSearch = signal('');
  readonly explorerAssessmentFilter = signal('');
  readonly explorerStudentFilter = signal('');
  readonly explorerAttendanceFilter = signal('');
  readonly explorerPage = signal(1);
  readonly explorerPageSize = signal(10);

  // Modals
  readonly singleModalOpen = signal(false);
  readonly editingMark = signal<InternalMark | null>(null);
  readonly modalError = signal<string | null>(null);
  readonly auditTargetMark = signal<InternalMark | null>(null);
  readonly auditLogs = signal<InternalMarkAuditResponse[]>([]);
  readonly auditLoading = signal(false);

  readonly activeFaculties = computed(() => this.faculties().filter((f) => f.active));
  readonly activeStudents = computed(() => this.students().filter((s) => s.active));

  readonly subjectsForFilter = computed(() => {
    const sem = this.selectedSemesterId();
    return this.subjects().filter((s) => !sem || String(s.semester) === sem);
  });

  readonly filteredAssessments = computed(() => {
    const ay = this.selectedAcademicYearId();
    const sem = this.selectedSemesterId();
    const sub = this.selectedSubjectId();
    return this.assessments().filter((a) => {
      if (ay && String(a.academicYearId) !== ay) return false;
      if (sem && String(a.semesterId) !== sem) return false;
      if (sub && String(a.subjectId) !== sub) return false;
      return true;
    });
  });

  readonly selectedAssessment = computed(() => {
    const id = this.selectedAssessmentId();
    return id ? this.assessments().find((a) => a.id === id) || null : null;
  });

  readonly assessmentMarks = computed(() => {
    const id = this.selectedAssessmentId();
    return id ? this.allMarks().filter((m) => m.assessment.id === id) : [];
  });

  readonly assessmentAbsentCount = computed(
    () => this.assessmentMarks().filter((m) => m.attendanceStatus === 'ABSENT').length
  );

  readonly assessmentAvgMarks = computed(() => {
    const present = this.assessmentMarks().filter(
      (m) => m.attendanceStatus === 'PRESENT' && m.marksObtained !== null
    );
    if (present.length === 0) return '—';
    const avg = present.reduce((acc, m) => acc + (m.marksObtained ?? 0), 0) / present.length;
    return avg.toFixed(1);
  });

  readonly filteredExplorerMarks = computed(() => {
    const q = this.explorerSearch().trim().toLowerCase();
    const assessId = this.explorerAssessmentFilter();
    const studentId = this.explorerStudentFilter();
    const att = this.explorerAttendanceFilter();

    return this.allMarks().filter((m) => {
      if (assessId && String(m.assessment.id) !== assessId) return false;
      if (studentId && String(m.studentId) !== studentId) return false;
      if (att && m.attendanceStatus !== att) return false;
      if (q) {
        const hay = `${this.studentName(m.studentId)} ${this.studentMeta(m.studentId)} ${m.assessment.assessmentName} ${m.remarks ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly pagedExplorerMarks = computed(() => {
    const start = (this.explorerPage() - 1) * this.explorerPageSize();
    return this.filteredExplorerMarks().slice(start, start + this.explorerPageSize());
  });

  readonly singleMarkForm = this.fb.group({
    studentId: [null as number | null, [Validators.required, Validators.min(1)]],
    attendanceStatus: ['PRESENT' as AttendanceStatus, [Validators.required]],
    marksObtained: [null as number | null, [Validators.min(0)]],
    enteredBy: [null as number | null, [Validators.required, Validators.min(1)]],
    remarks: ['', [Validators.maxLength(255)]]
  });

  readonly editMarkForm = this.fb.group({
    attendanceStatus: ['PRESENT' as AttendanceStatus, [Validators.required]],
    marksObtained: [null as number | null, [Validators.min(0)]],
    modifiedBy: [null as number | null, [Validators.required, Validators.min(1)]],
    reason: ['', [Validators.required, Validators.maxLength(500)]],
    remarks: ['', [Validators.maxLength(255)]]
  });

  ngOnInit(): void {
    const qpId = this.route.snapshot.queryParamMap.get('assessmentId');
    if (qpId) {
      this.selectedAssessmentId.set(Number(qpId));
    }
    this.loadAllData();
  }

  loadAllData(): void {
    this.loading.set(true);
    forkJoin({
      assessments: this.assessmentService.getAll(),
      students: this.studentService.getAll(),
      faculties: this.facultyService.getAll(),
      subjects: this.subjectService.getAll(),
      marks: this.markService.getAll()
    }).subscribe({
      next: (res) => {
        this.assessments.set(res.assessments);
        this.students.set(res.students);
        this.faculties.set(res.faculties);
        this.subjects.set(res.subjects);
        this.allMarks.set(res.marks);

        if (!this.actingFacultyId() && res.faculties.some((f) => f.active)) {
          const firstActive = res.faculties.find((f) => f.active);
          if (firstActive) this.actingFacultyId.set(firstActive.id);
        }

        if (!this.selectedAssessmentId() && res.assessments.length > 0) {
          const draft = res.assessments.find((a) => a.status === 'DRAFT') || res.assessments[0];
          this.selectedAssessmentId.set(draft.id);
        }

        this.rebuildBulkSheet();
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  onContextChange(kind: 'ay' | 'sem' | 'sub', value: string): void {
    if (kind === 'ay') this.selectedAcademicYearId.set(value);
    if (kind === 'sem') this.selectedSemesterId.set(value);
    if (kind === 'sub') this.selectedSubjectId.set(value);

    const visible = this.filteredAssessments();
    if (!visible.some((a) => a.id === this.selectedAssessmentId())) {
      this.selectedAssessmentId.set(visible[0]?.id ?? null);
    }
    this.rebuildBulkSheet();
  }

  onSelectAssessment(id: number | null): void {
    this.selectedAssessmentId.set(id ? Number(id) : null);
    this.bulkSheetError.set(null);
    this.rebuildBulkSheet();
  }

  toggleShowAllSemestersInBulk(showAll: boolean): void {
    this.showAllSemestersInBulk.set(showAll);
    this.rebuildBulkSheet();
  }

  private rebuildBulkSheet(): void {
    const assessment = this.selectedAssessment();
    if (!assessment) {
      this.bulkSheetRows.set([]);
      return;
    }

    const existingStudentIds = new Set(
      this.allMarks()
        .filter((m) => m.assessment.id === assessment.id)
        .map((m) => m.studentId)
    );

    const eligible = this.activeStudents().filter((st) => {
      if (existingStudentIds.has(st.id)) return false;
      if (!this.showAllSemestersInBulk() && st.semester !== assessment.semesterId) {
        return false;
      }
      return true;
    });

    this.bulkSheetRows.set(
      eligible.map((student) => ({
        selected: false,
        student,
        attendanceStatus: 'PRESENT',
        marksObtained: null,
        remarks: ''
      }))
    );
  }

  selectedBulkCount(): number {
    return this.bulkSheetRows().filter((r) => r.selected).length;
  }

  allBulkSelected(): boolean {
    const rows = this.bulkSheetRows();
    return rows.length > 0 && rows.every((r) => r.selected);
  }

  toggleSelectAllBulk(checked: boolean): void {
    for (const row of this.bulkSheetRows()) {
      row.selected = checked;
    }
  }

  onBulkAttendanceChange(row: BulkEntryRow, status: AttendanceStatus): void {
    if (status === 'ABSENT') {
      row.marksObtained = null;
    }
  }

  submitBulkSheet(): void {
    const assessment = this.selectedAssessment();
    const facultyId = this.actingFacultyId();

    if (!assessment) return;
    if (!facultyId) {
      this.bulkSheetError.set('Please select the Acting Faculty ("Entered By") above before submitting.');
      return;
    }

    const selectedRows = this.bulkSheetRows().filter((r) => r.selected);
    if (selectedRows.length === 0) {
      this.bulkSheetError.set('Select at least one student row to submit.');
      return;
    }

    for (const row of selectedRows) {
      if (row.attendanceStatus === 'PRESENT') {
        if (row.marksObtained === null || row.marksObtained === undefined || Number.isNaN(row.marksObtained)) {
          this.bulkSheetError.set(`Marks are required for PRESENT student ${row.student.studentName}.`);
          return;
        }
        if (row.marksObtained < 0 || row.marksObtained > assessment.maxMarks) {
          this.bulkSheetError.set(
            `Marks for ${row.student.studentName} must be between 0 and ${assessment.maxMarks}.`
          );
          return;
        }
      }
    }

    const payload: CreateInternalMarkRequest[] = selectedRows.map((row) => ({
      assessmentId: assessment.id,
      studentId: row.student.id,
      attendanceStatus: row.attendanceStatus,
      marksObtained: row.attendanceStatus === 'ABSENT' ? null : Number(row.marksObtained),
      remarks: row.remarks.trim() || null,
      enteredBy: facultyId
    }));

    this.submitting.set(true);
    this.bulkSheetError.set(null);

    this.markService.createBulk(payload).subscribe({
      next: (saved) => {
        this.submitting.set(false);
        this.notify.success(`Saved ${saved.length} student mark(s) successfully.`);
        this.loadAllData();
      },
      error: (err) => {
        this.submitting.set(false);
        this.bulkSheetError.set(extractApiErrorMessage(err));
      }
    });
  }

  openSingleCreateModal(): void {
    this.modalError.set(null);
    this.singleMarkForm.reset({
      studentId: null,
      attendanceStatus: 'PRESENT',
      marksObtained: null,
      enteredBy: this.actingFacultyId(),
      remarks: ''
    });
    this.singleMarkForm.get('marksObtained')?.enable();
    this.singleModalOpen.set(true);
  }

  onSingleAttendanceChange(): void {
    const status = this.singleMarkForm.get('attendanceStatus')?.value;
    const ctrl = this.singleMarkForm.get('marksObtained');
    if (status === 'ABSENT') {
      ctrl?.setValue(null);
      ctrl?.disable();
    } else {
      ctrl?.enable();
    }
  }

  submitSingleMark(): void {
    const assessment = this.selectedAssessment();
    if (!assessment) return;

    if (this.singleMarkForm.invalid) {
      this.singleMarkForm.markAllAsTouched();
      this.modalError.set('Please complete all required fields.');
      return;
    }

    const v = this.singleMarkForm.getRawValue();
    const attendance = v.attendanceStatus as AttendanceStatus;

    if (attendance === 'PRESENT') {
      if (v.marksObtained === null || v.marksObtained === undefined) {
        this.modalError.set('Marks are required for PRESENT students.');
        return;
      }
      if (Number(v.marksObtained) < 0 || Number(v.marksObtained) > assessment.maxMarks) {
        this.modalError.set(`Marks must be between 0 and ${assessment.maxMarks}.`);
        return;
      }
    }

    const payload: CreateInternalMarkRequest = {
      assessmentId: assessment.id,
      studentId: Number(v.studentId),
      attendanceStatus: attendance,
      marksObtained: attendance === 'ABSENT' ? null : Number(v.marksObtained),
      remarks: v.remarks?.trim() || null,
      enteredBy: Number(v.enteredBy)
    };

    this.submitting.set(true);
    this.modalError.set(null);

    this.markService.create(payload).subscribe({
      next: () => {
        this.submitting.set(false);
        this.singleModalOpen.set(false);
        this.notify.success('Student mark recorded successfully.');
        this.loadAllData();
      },
      error: (err) => {
        this.submitting.set(false);
        this.modalError.set(extractApiErrorMessage(err));
      }
    });
  }

  openEditModal(mark: InternalMark): void {
    if (mark.assessment.status !== 'DRAFT') {
      this.notify.warning('Only DRAFT assessments allow mark updates.');
      return;
    }
    this.modalError.set(null);
    this.editingMark.set(mark);
    this.editMarkForm.reset({
      attendanceStatus: mark.attendanceStatus,
      marksObtained: mark.marksObtained,
      modifiedBy: this.actingFacultyId() || mark.enteredBy,
      reason: '',
      remarks: mark.remarks ?? ''
    });
    if (mark.attendanceStatus === 'ABSENT') {
      this.editMarkForm.get('marksObtained')?.disable();
    } else {
      this.editMarkForm.get('marksObtained')?.enable();
    }
  }

  onEditAttendanceChange(): void {
    const status = this.editMarkForm.get('attendanceStatus')?.value;
    const ctrl = this.editMarkForm.get('marksObtained');
    if (status === 'ABSENT') {
      ctrl?.setValue(null);
      ctrl?.disable();
    } else {
      ctrl?.enable();
    }
  }

  submitEditMark(): void {
    const mark = this.editingMark();
    if (!mark) return;

    if (this.editMarkForm.invalid) {
      this.editMarkForm.markAllAsTouched();
      this.modalError.set('Please select Modified By faculty and enter a Modification Reason.');
      return;
    }

    const v = this.editMarkForm.getRawValue();
    const attendance = v.attendanceStatus as AttendanceStatus;

    if (attendance === 'PRESENT') {
      if (v.marksObtained === null || v.marksObtained === undefined) {
        this.modalError.set('Marks are required for PRESENT students.');
        return;
      }
      if (Number(v.marksObtained) < 0 || Number(v.marksObtained) > mark.assessment.maxMarks) {
        this.modalError.set(`Marks must be between 0 and ${mark.assessment.maxMarks}.`);
        return;
      }
    }

    const payload: UpdateInternalMarkRequest = {
      attendanceStatus: attendance,
      marksObtained: attendance === 'ABSENT' ? null : Number(v.marksObtained),
      remarks: v.remarks?.trim() || null,
      modifiedBy: Number(v.modifiedBy),
      reason: String(v.reason).trim()
    };

    this.submitting.set(true);
    this.modalError.set(null);

    this.markService.update(mark.id, payload).subscribe({
      next: () => {
        this.submitting.set(false);
        this.editingMark.set(null);
        this.notify.success('Marks updated and audit log recorded.');
        this.loadAllData();
      },
      error: (err) => {
        this.submitting.set(false);
        this.modalError.set(extractApiErrorMessage(err));
      }
    });
  }

  openAuditModal(mark: InternalMark): void {
    this.auditTargetMark.set(mark);
    this.auditLogs.set([]);
    this.auditLoading.set(true);
    this.markService.getAuditHistory(mark.id).subscribe({
      next: (logs) => {
        this.auditLogs.set(logs);
        this.auditLoading.set(false);
      },
      error: () => this.auditLoading.set(false)
    });
  }

  async submitSelectedAssessment(a: InternalAssessment): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Submit Assessment',
      message: `Submit "${a.assessmentName}"? Status will move from DRAFT to SUBMITTED.`,
      confirmText: 'Submit'
    });
    if (!ok) return;
    this.assessmentService.submit(a.id).subscribe({
      next: () => {
        this.notify.success('Assessment submitted.');
        this.loadAllData();
      }
    });
  }

  async lockSelectedAssessment(a: InternalAssessment): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Lock Assessment',
      message: `Lock "${a.assessmentName}"? Marks will be frozen and cannot be modified.`,
      confirmText: 'Lock',
      variant: 'warning'
    });
    if (!ok) return;
    this.assessmentService.lock(a.id).subscribe({
      next: () => {
        this.notify.success('Assessment locked.');
        this.loadAllData();
      }
    });
  }

  async unlockSelectedAssessment(a: InternalAssessment): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Unlock Assessment',
      message: `Unlock "${a.assessmentName}" back to DRAFT?`,
      confirmText: 'Unlock',
      variant: 'danger'
    });
    if (!ok) return;
    this.assessmentService.unlock(a.id).subscribe({
      next: () => {
        this.notify.success('Assessment unlocked to DRAFT.');
        this.loadAllData();
      }
    });
  }

  onExplorerSearch(value: string): void {
    this.explorerSearch.set(value);
    this.explorerPage.set(1);
  }

  onExplorerFilter(kind: 'assess' | 'student' | 'att', value: string): void {
    if (kind === 'assess') this.explorerAssessmentFilter.set(value);
    if (kind === 'student') this.explorerStudentFilter.set(value);
    if (kind === 'att') this.explorerAttendanceFilter.set(value);
    this.explorerPage.set(1);
  }

  scorePercent(obtained: number | null, max: number): number {
    if (obtained === null || max <= 0) return 0;
    return Math.min(100, Math.max(0, Math.round((obtained / max) * 100)));
  }

  studentName(studentId: number): string {
    return this.students().find((s) => s.id === studentId)?.studentName || `Student #${studentId}`;
  }

  studentMeta(studentId: number): string {
    const s = this.students().find((st) => st.id === studentId);
    return s ? `${s.registerNumber} · ${s.departmentName}` : 'Unlinked Student ID';
  }

  facultyName(facultyId: number): string {
    const f = this.faculties().find((fac) => fac.id === facultyId);
    return f ? `${f.facultyName} (${f.employeeNumber})` : `Faculty #${facultyId}`;
  }

  subjectLabel(subjectId: number): string {
    const s = this.subjects().find((sub) => sub.id === subjectId);
    return s ? `${s.subjectCode} - ${s.subjectName}` : `Subject #${subjectId}`;
  }

  subjectShort(subjectId: number): string {
    const s = this.subjects().find((sub) => sub.id === subjectId);
    return s ? s.subjectCode : `Sub #${subjectId}`;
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
