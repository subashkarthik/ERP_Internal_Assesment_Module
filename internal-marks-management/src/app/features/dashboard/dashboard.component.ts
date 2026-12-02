import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AssessmentService } from '../../core/services/assessment.service';
import { AssignmentService } from '../../core/services/assignment.service';
import { FacultyService } from '../../core/services/faculty.service';
import { GuideService } from '../../core/services/guide.service';
import { InternalMarkService } from '../../core/services/internal-mark.service';
import { StudentService } from '../../core/services/student.service';
import { SubjectService } from '../../core/services/subject.service';
import {
  ACADEMIC_YEAR_OPTIONS,
  FacultySubjectAssignment,
  InternalAssessment,
  InternalFaculty,
  InternalMark,
  InternalStudent,
  InternalSubject
} from '../../shared/models/erp.models';

interface ActivityItem {
  id: string;
  title: string;
  subtitle: string;
  timestamp: string;
  badge: string;
  badgeClass: string;
}

interface FacultyLoadSummary {
  facultyId: number;
  facultyName: string;
  employeeNumber: string;
  departmentName: string;
  activeCount: number;
  subjects: string[];
}

interface DepartmentStat {
  name: string;
  students: number;
  faculty: number;
  subjects: number;
  total: number;
  pct: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <div class="erp-card college-banner">
      <div class="college-logo-wrap">
        <img
          src="ES Eng Clg logo-01.png"
          alt="E.S. College of Engineering and Technology"
          class="college-banner-img"
        />
      </div>
      <div class="college-banner-meta">
        <span class="badge badge-primary">INTERNAL MARKS &amp; ACADEMICS ERP</span>
        <div class="cell-secondary" style="margin-top: 0.35rem;">
          Villupuram · Live Spring Boot &amp; PostgreSQL Portal
        </div>
      </div>
    </div>

    <div class="page-header">
      <div>
        <h1 class="page-title">Your campus, at a glance.</h1>
        <p class="page-subtitle">
          Live operational intelligence across students, faculty, curriculum subjects, internal assessments, and marks.
        </p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-secondary" (click)="loadDashboard()" [disabled]="loading()">
          @if (loading()) {
            <span class="spinner"></span>
          }
          Sync Live Data
        </button>
        <a routerLink="/assessments" class="btn btn-secondary">+ New Assessment</a>
        <a routerLink="/internal-marks" class="btn btn-primary">+ Enter Marks</a>
      </div>
    </div>

    @if (guideService.showGuides()) {
      <section class="erp-card journey-card">
        <div class="journey-header">
          <div>
            <span class="badge badge-primary">BEGINNER GUIDE · 5-STEP ERP FLOW</span>
            <p class="cell-secondary" style="margin-top: 0.35rem;">
              New to ES College ERP? Follow these 5 steps left-to-right to set up your semester and lock internal marks.
            </p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" (click)="guideService.toggleGuides()">
            Hide Guide
          </button>
        </div>

        <div class="journey-steps">
          <a routerLink="/students" class="journey-step">
            <div class="journey-num">1</div>
            <div class="journey-meta">
              <div class="journey-title">Enroll Students</div>
              <div class="journey-count">{{ students().length }} registered</div>
            </div>
          </a>
          <a routerLink="/faculty" class="journey-step">
            <div class="journey-num">2</div>
            <div class="journey-meta">
              <div class="journey-title">Add Faculty</div>
              <div class="journey-count">{{ faculties().length }} faculty</div>
            </div>
          </a>
          <a routerLink="/subjects" class="journey-step">
            <div class="journey-num">3</div>
            <div class="journey-meta">
              <div class="journey-title">Define Subjects</div>
              <div class="journey-count">{{ subjects().length }} subjects</div>
            </div>
          </a>
          <a routerLink="/assignments" class="journey-step">
            <div class="journey-num">4</div>
            <div class="journey-meta">
              <div class="journey-title">Assign Subjects</div>
              <div class="journey-count">{{ activeAssignmentsCount() }} active maps</div>
            </div>
          </a>
          <a routerLink="/internal-marks" class="journey-step journey-step-accent">
            <div class="journey-num">5</div>
            <div class="journey-meta">
              <div class="journey-title">Assess &amp; Marks</div>
              <div class="journey-count">{{ assessments().length }} exams · {{ marks().length }} marks</div>
            </div>
          </a>
        </div>
      </section>
    }

    @if (loading() && !loadedOnce()) {
      <div class="erp-card loading-state">
        <span class="spinner"></span>
        <span>Loading live metrics from Spring Boot API...</span>
      </div>
    } @else {
      <!-- 5 KPI Cards -->
      <section class="kpi-grid">
        <a routerLink="/students" class="erp-card kpi-card">
          <div class="kpi-top">
            <div class="kpi-icon kpi-indigo">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <span class="badge badge-success">{{ activeRatio(activeStudentsCount(), students().length) }}% active</span>
          </div>
          <div class="kpi-label">Total Students</div>
          <div class="kpi-value">{{ students().length }}</div>
          <div class="kpi-bar">
            <div class="kpi-bar-fill fill-indigo" [style.width.%]="activeRatio(activeStudentsCount(), students().length)"></div>
          </div>
          <div class="kpi-meta">{{ activeStudentsCount() }} active &middot; {{ students().length - activeStudentsCount() }} inactive</div>
        </a>

        <a routerLink="/faculty" class="erp-card kpi-card">
          <div class="kpi-top">
            <div class="kpi-icon kpi-sky">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" />
              </svg>
            </div>
            <span class="badge badge-info">{{ facultyDepartmentsCount() }} depts</span>
          </div>
          <div class="kpi-label">Total Faculty</div>
          <div class="kpi-value">{{ faculties().length }}</div>
          <div class="kpi-bar">
            <div class="kpi-bar-fill fill-sky" [style.width.%]="activeRatio(activeFacultiesCount(), faculties().length)"></div>
          </div>
          <div class="kpi-meta">{{ activeFacultiesCount() }} active faculty members</div>
        </a>

        <a routerLink="/subjects" class="erp-card kpi-card">
          <div class="kpi-top">
            <div class="kpi-icon kpi-emerald">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
              </svg>
            </div>
            <span class="badge badge-success">{{ activeAssignmentsCount() }} assigned</span>
          </div>
          <div class="kpi-label">Total Subjects</div>
          <div class="kpi-value">{{ subjects().length }}</div>
          <div class="kpi-bar">
            <div class="kpi-bar-fill fill-emerald" [style.width.%]="activeRatio(activeSubjectsCount(), subjects().length)"></div>
          </div>
          <div class="kpi-meta">{{ activeSubjectsCount() }} active curriculum subjects</div>
        </a>

        <a routerLink="/assessments" class="erp-card kpi-card">
          <div class="kpi-top">
            <div class="kpi-icon kpi-amber">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </div>
            <span class="badge badge-warning">{{ draftCount() }} open draft</span>
          </div>
          <div class="kpi-label">Total Assessments</div>
          <div class="kpi-value">{{ assessments().length }}</div>
          <div class="kpi-bar">
            <div class="kpi-bar-fill fill-amber" [style.width.%]="lockedPct()"></div>
          </div>
          <div class="kpi-meta">{{ submittedCount() }} submitted &middot; {{ lockedCount() }} locked</div>
        </a>

        <a routerLink="/internal-marks" class="erp-card kpi-card">
          <div class="kpi-top">
            <div class="kpi-icon kpi-violet">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 3v18h18" />
                <path d="m19 9-5 5-4-4-3 3" />
              </svg>
            </div>
            <span class="badge badge-primary">{{ averageScorePct() }}% avg</span>
          </div>
          <div class="kpi-label">Marks Entries</div>
          <div class="kpi-value">{{ marks().length }}</div>
          <div class="kpi-bar">
            <div class="kpi-bar-fill fill-violet" [style.width.%]="attendanceRatePct()"></div>
          </div>
          <div class="kpi-meta">{{ presentMarksCount() }} present &middot; {{ absentMarksCount() }} absent</div>
        </a>
      </section>

      <!-- Analytics Visualizations Row -->
      <section class="analytics-grid">
        <!-- 1. Assessment Lifecycle Donut -->
        <div class="erp-card">
          <div class="erp-card-header">
            <div>
              <h3>Assessment Lifecycle</h3>
              <p class="cell-secondary">Status split across all exams</p>
            </div>
            <a routerLink="/assessments" class="btn btn-secondary btn-sm">Open</a>
          </div>
          <div class="erp-card-body donut-wrap">
            <div class="donut-box">
              <svg viewBox="0 0 120 120" class="donut-svg">
                <circle class="donut-track" cx="60" cy="60" r="46" />
                @if (assessments().length > 0) {
                  <circle
                    class="donut-seg seg-draft"
                    cx="60"
                    cy="60"
                    r="46"
                    [attr.stroke-dasharray]="donutDash(draftCount(), assessments().length)"
                    stroke-dashoffset="0"
                  />
                  <circle
                    class="donut-seg seg-submitted"
                    cx="60"
                    cy="60"
                    r="46"
                    [attr.stroke-dasharray]="donutDash(submittedCount(), assessments().length)"
                    [attr.stroke-dashoffset]="-donutOffset(draftCount(), assessments().length)"
                  />
                  <circle
                    class="donut-seg seg-locked"
                    cx="60"
                    cy="60"
                    r="46"
                    [attr.stroke-dasharray]="donutDash(lockedCount(), assessments().length)"
                    [attr.stroke-dashoffset]="-donutOffset(draftCount() + submittedCount(), assessments().length)"
                  />
                }
              </svg>
              <div class="donut-center">
                <div class="donut-total">{{ assessments().length }}</div>
                <div class="donut-sub">Exams</div>
              </div>
            </div>

            <div class="donut-legend">
              <div class="legend-row">
                <span class="legend-dot" style="background: var(--warning);"></span>
                <span class="legend-name">DRAFT (Editable)</span>
                <strong>{{ draftCount() }} ({{ draftPct() }}%)</strong>
              </div>
              <div class="legend-row">
                <span class="legend-dot" style="background: var(--info);"></span>
                <span class="legend-name">SUBMITTED</span>
                <strong>{{ submittedCount() }} ({{ submittedPct() }}%)</strong>
              </div>
              <div class="legend-row">
                <span class="legend-dot" style="background: var(--success);"></span>
                <span class="legend-name">LOCKED (Final)</span>
                <strong>{{ lockedCount() }} ({{ lockedPct() }}%)</strong>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. Marks & Attendance Performance Ring -->
        <div class="erp-card">
          <div class="erp-card-header">
            <div>
              <h3>Performance &amp; Attendance</h3>
              <p class="cell-secondary">Computed from {{ marks().length }} live mark entries</p>
            </div>
            <a routerLink="/internal-marks" class="btn btn-secondary btn-sm">Marks Sheet</a>
          </div>
          <div class="erp-card-body perf-body">
            <div class="perf-metrics">
              <div class="perf-box">
                <div class="perf-val text-success">{{ attendanceRatePct() }}%</div>
                <div class="perf-label">Attendance Rate</div>
                <div class="cell-secondary">{{ presentMarksCount() }} / {{ marks().length }} present</div>
              </div>
              <div class="perf-box">
                <div class="perf-val text-accent">{{ averageScorePct() }}%</div>
                <div class="perf-label">Average Score</div>
                <div class="cell-secondary">Across evaluated scripts</div>
              </div>
            </div>

            <div class="perf-bars">
              <div class="status-row">
                <div class="status-row-top">
                  <span class="cell-secondary">Present Entries</span>
                  <strong>{{ presentMarksCount() }}</strong>
                </div>
                <div class="progress-track">
                  <div class="progress-fill fill-success" [style.width.%]="attendanceRatePct()"></div>
                </div>
              </div>
              <div class="status-row">
                <div class="status-row-top">
                  <span class="cell-secondary">Absent Entries</span>
                  <strong>{{ absentMarksCount() }}</strong>
                </div>
                <div class="progress-track">
                  <div class="progress-fill fill-danger" [style.width.%]="100 - attendanceRatePct()"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 3. Department Breakdown -->
        <div class="erp-card">
          <div class="erp-card-header">
            <div>
              <h3>Department Footprint</h3>
              <p class="cell-secondary">Students, faculty &amp; subjects per department</p>
            </div>
          </div>
          <div class="erp-card-body">
            @if (departmentStats().length === 0) {
              <div class="empty-state" style="padding: 1.5rem;">No department records yet.</div>
            } @else {
              <div class="dept-bars">
                @for (d of departmentStats().slice(0, 5); track d.name) {
                  <div class="dept-row">
                    <div class="dept-row-top">
                      <span class="cell-primary">{{ d.name }}</span>
                      <span class="cell-secondary">
                        {{ d.students }} stu · {{ d.faculty }} fac · {{ d.subjects }} sub
                      </span>
                    </div>
                    <div class="progress-track">
                      <div class="progress-fill fill-indigo" [style.width.%]="d.pct"></div>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      </section>

      <!-- Main Workspace Row -->
      <section class="dashboard-grid">
        <div class="dashboard-col">
          <!-- Featured Assessments Spotlight -->
          <div class="erp-card">
            <div class="erp-card-header">
              <div>
                <h3>Assessments Spotlight</h3>
                <p class="cell-secondary">Jump directly into marks entry or submit/lock</p>
              </div>
              <a routerLink="/assessments" class="btn btn-secondary btn-sm">View All</a>
            </div>
            <div class="erp-card-body">
              @if (assessments().length === 0) {
                <div class="empty-state">No assessments created yet.</div>
              } @else {
                <div class="spotlight-list">
                  @for (a of assessments().slice(0, 4); track a.id) {
                    <div class="spotlight-card" [class.is-draft]="a.status === 'DRAFT'">
                      <div class="spotlight-left">
                        <div class="spotlight-icon" [class.active-icon]="a.status === 'DRAFT'">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                          </svg>
                        </div>
                        <div>
                          <div class="cell-primary">{{ a.assessmentName }}</div>
                          <div class="cell-secondary">
                            {{ subjectLabel(a.subjectId) }} &middot; {{ yearLabel(a.academicYearId) }} &middot; Sem {{ a.semesterId }} &middot; Max {{ a.maxMarks }}
                          </div>
                        </div>
                      </div>
                      <div class="spotlight-right">
                        <span
                          class="badge"
                          [class.badge-warning]="a.status === 'DRAFT'"
                          [class.badge-info]="a.status === 'SUBMITTED'"
                          [class.badge-success]="a.status === 'LOCKED'"
                        >
                          <span class="badge-dot"></span>
                          {{ a.status }}
                        </span>
                        <a
                          [routerLink]="['/internal-marks']"
                          [queryParams]="{ assessmentId: a.id }"
                          class="btn btn-secondary btn-sm"
                        >
                          Marks &rarr;
                        </a>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          </div>

          <!-- Faculty Assignment Summary -->
          <div class="erp-card">
            <div class="erp-card-header">
              <div>
                <h3>Faculty Assignment Summary</h3>
                <p class="cell-secondary">
                  {{ activeAssignmentsCount() }} active / {{ assignments().length }} total allocations
                </p>
              </div>
              <a routerLink="/assignments" class="btn btn-secondary btn-sm">Manage Assignments</a>
            </div>
            <div class="table-responsive">
              @if (facultySummaries().length === 0) {
                <div class="empty-state">No faculty-subject assignments found yet.</div>
              } @else {
                <table class="erp-table">
                  <thead>
                    <tr>
                      <th>Faculty</th>
                      <th>Department</th>
                      <th>Active Load</th>
                      <th>Assigned Subjects</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of facultySummaries().slice(0, 6); track row.facultyId) {
                      <tr>
                        <td>
                          <div class="entity-cell">
                            <div class="avatar-badge avatar-indigo">{{ initials(row.facultyName) }}</div>
                            <div>
                              <div class="cell-primary">{{ row.facultyName }}</div>
                              <div class="cell-secondary">{{ row.employeeNumber }}</div>
                            </div>
                          </div>
                        </td>
                        <td>{{ row.departmentName }}</td>
                        <td>
                          <span class="badge badge-primary">{{ row.activeCount }} subject(s)</span>
                        </td>
                        <td>
                          <div class="code-tags">
                            @for (code of row.subjects.slice(0, 3); track code) {
                              <span class="mono-code">{{ code }}</span>
                            }
                            @if (row.subjects.length > 3) {
                              <span class="cell-secondary">+{{ row.subjects.length - 3 }}</span>
                            }
                          </div>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              }
            </div>
          </div>
        </div>

        <!-- Right Column: Recent Activities -->
        <div class="dashboard-col">
          <div class="erp-card">
            <div class="erp-card-header">
              <div>
                <h3>Recent Campus Activity</h3>
                <p class="cell-secondary">Latest updates across marks, exams &amp; allocations</p>
              </div>
              <a routerLink="/audit-history" class="btn btn-secondary btn-sm">Audit Log</a>
            </div>
            <div class="erp-card-body">
              @if (recentActivities().length === 0) {
                <div class="empty-state">No recorded activities yet.</div>
              } @else {
                <div class="activity-feed">
                  @for (act of recentActivities(); track act.id) {
                    <div class="activity-item">
                      <div class="activity-main">
                        <div class="activity-title">{{ act.title }}</div>
                        <div class="activity-sub">{{ act.subtitle }}</div>
                      </div>
                      <div class="activity-meta">
                        <span [class]="act.badgeClass">{{ act.badge }}</span>
                        <span class="activity-time">{{ act.timestamp | date: 'dd MMM, HH:mm' }}</span>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      </section>
    }
  `,
  styles: [
    `
      .college-banner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1.25rem;
        padding: 0.9rem 1.25rem;
        margin-bottom: 1.35rem;
        flex-wrap: wrap;
        border-color: var(--border-accent);
      }

      .college-logo-wrap {
        background: #ffffff;
        padding: 0.45rem 0.9rem;
        border-radius: 12px;
        display: inline-flex;
        align-items: center;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.12);
      }

      .college-banner-img {
        height: 48px;
        width: auto;
        max-width: 100%;
        object-fit: contain;
        display: block;
      }

      .college-banner-meta {
        text-align: right;
      }

      @media (max-width: 720px) {
        .college-banner-meta {
          text-align: left;
        }
      }

      .journey-card {
        padding: 1.15rem 1.35rem;
        margin-bottom: 1.35rem;
        background: linear-gradient(
          135deg,
          var(--bg-surface) 0%,
          color-mix(in srgb, var(--accent-primary) 12%, var(--bg-surface)) 100%
        );
      }

      .journey-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 1rem;
        margin-bottom: 1rem;
      }

      .journey-steps {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 0.75rem;
      }

      .journey-step {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.75rem 0.9rem;
        border-radius: 12px;
        background: var(--bg-surface-elevated);
        border: 1px solid var(--border-subtle);
        transition: all 0.16s ease;
      }

      .journey-step:hover {
        border-color: var(--accent-primary);
        transform: translateY(-2px);
      }

      .journey-step-accent {
        border-color: var(--border-accent);
        background: var(--accent-primary-soft);
      }

      .journey-num {
        width: 28px;
        height: 28px;
        border-radius: 8px;
        background: var(--accent-primary);
        color: #ffffff;
        font-weight: 700;
        font-size: 0.82rem;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .journey-title {
        font-weight: 600;
        font-size: 0.85rem;
      }

      .journey-count {
        font-size: 0.75rem;
        color: var(--text-secondary);
      }

      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(225px, 1fr));
        gap: 1rem;
        margin-bottom: 1.35rem;
      }

      .kpi-card {
        padding: 1.15rem 1.25rem;
        display: flex;
        flex-direction: column;
        transition: transform 0.16s ease, border-color 0.16s ease;
      }

      .kpi-card:hover {
        transform: translateY(-2px);
        border-color: var(--accent-primary);
      }

      .kpi-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 0.85rem;
      }

      .kpi-icon {
        width: 42px;
        height: 42px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .kpi-indigo {
        background: var(--accent-primary-soft);
        color: var(--accent-primary);
      }
      .kpi-sky {
        background: var(--info-soft);
        color: var(--info);
      }
      .kpi-emerald {
        background: var(--success-soft);
        color: var(--success);
      }
      .kpi-amber {
        background: var(--warning-soft);
        color: var(--warning);
      }
      .kpi-violet {
        background: var(--violet-soft);
        color: var(--violet);
      }

      .kpi-label {
        font-size: 0.79rem;
        color: var(--text-secondary);
        font-weight: 600;
      }

      .kpi-value {
        font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
        font-size: 1.75rem;
        font-weight: 700;
        line-height: 1.15;
        margin-top: 0.2rem;
      }

      .kpi-bar {
        height: 5px;
        border-radius: 999px;
        background: var(--bg-surface-elevated);
        overflow: hidden;
        margin: 0.75rem 0 0.45rem;
      }

      .kpi-bar-fill {
        height: 100%;
        border-radius: 999px;
        transition: width 0.4s ease;
      }

      .fill-indigo {
        background: var(--accent-primary);
      }
      .fill-sky {
        background: var(--info);
      }
      .fill-emerald {
        background: var(--success);
      }
      .fill-amber {
        background: var(--warning);
      }
      .fill-violet {
        background: var(--violet);
      }
      .fill-success {
        background: var(--success);
      }
      .fill-danger {
        background: var(--danger);
      }

      .kpi-meta {
        font-size: 0.75rem;
        color: var(--text-muted);
      }

      .analytics-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 1.25rem;
        margin-bottom: 1.35rem;
      }

      .donut-wrap {
        display: flex;
        align-items: center;
        gap: 1.35rem;
        flex-wrap: wrap;
      }

      .donut-box {
        position: relative;
        width: 124px;
        height: 124px;
        flex-shrink: 0;
      }

      .donut-svg {
        width: 100%;
        height: 100%;
        transform: rotate(-90deg);
      }

      .donut-track {
        fill: none;
        stroke: var(--bg-surface-elevated);
        stroke-width: 13;
      }

      .donut-seg {
        fill: none;
        stroke-width: 13;
        stroke-linecap: butt;
        transition: stroke-dasharray 0.4s ease;
      }

      .seg-draft {
        stroke: var(--warning);
      }
      .seg-submitted {
        stroke: var(--info);
      }
      .seg-locked {
        stroke: var(--success);
      }

      .donut-center {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
      }

      .donut-total {
        font-family: 'Plus Jakarta Sans', sans-serif;
        font-size: 1.45rem;
        font-weight: 700;
        line-height: 1;
      }

      .donut-sub {
        font-size: 0.72rem;
        color: var(--text-muted);
        margin-top: 0.2rem;
      }

      .donut-legend {
        flex: 1;
        min-width: 150px;
        display: flex;
        flex-direction: column;
        gap: 0.65rem;
      }

      .legend-row {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.82rem;
      }

      .legend-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        flex-shrink: 0;
      }

      .legend-name {
        flex: 1;
        color: var(--text-secondary);
      }

      .perf-body {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }

      .perf-metrics {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.75rem;
      }

      .perf-box {
        padding: 0.75rem 0.9rem;
        border-radius: 11px;
        background: var(--bg-surface-elevated);
        border: 1px solid var(--border-subtle);
      }

      .perf-val {
        font-family: 'Plus Jakarta Sans', sans-serif;
        font-size: 1.5rem;
        font-weight: 700;
      }

      .perf-label {
        font-size: 0.78rem;
        font-weight: 600;
        margin-top: 0.1rem;
      }

      .text-success {
        color: var(--success);
      }
      .text-accent {
        color: var(--accent-primary);
      }

      .perf-bars,
      .dept-bars {
        display: flex;
        flex-direction: column;
        gap: 0.78rem;
      }

      .status-row-top,
      .dept-row-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        margin-bottom: 0.35rem;
        font-size: 0.81rem;
      }

      .progress-track {
        height: 7px;
        border-radius: 999px;
        background: var(--bg-surface-elevated);
        overflow: hidden;
      }

      .progress-fill {
        height: 100%;
        border-radius: 999px;
        transition: width 0.35s ease;
      }

      .dashboard-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
        gap: 1.25rem;
      }

      .dashboard-col {
        display: flex;
        flex-direction: column;
        gap: 1.25rem;
        min-width: 0;
      }

      .spotlight-list {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }

      .spotlight-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.95rem 1.05rem;
        border-radius: 13px;
        background: var(--bg-surface-elevated);
        border: 1px solid var(--border-subtle);
        flex-wrap: wrap;
      }

      .spotlight-card.is-draft {
        border-color: var(--border-accent);
        background: linear-gradient(
          90deg,
          var(--accent-primary-soft),
          var(--bg-surface-elevated) 65%
        );
      }

      .spotlight-left {
        display: flex;
        align-items: center;
        gap: 0.85rem;
      }

      .spotlight-icon {
        width: 40px;
        height: 40px;
        border-radius: 11px;
        background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
        color: var(--text-secondary);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .spotlight-icon.active-icon {
        background: var(--accent-primary);
        border-color: transparent;
        color: #ffffff;
        box-shadow: var(--accent-glow);
      }

      .spotlight-right {
        display: flex;
        align-items: center;
        gap: 0.65rem;
      }

      .avatar-indigo {
        background: var(--accent-primary-soft);
        color: var(--accent-primary);
      }

      .code-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 0.35rem;
        align-items: center;
      }

      .activity-feed {
        display: flex;
        flex-direction: column;
        gap: 0.8rem;
      }

      .activity-item {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 0.75rem;
        padding-bottom: 0.8rem;
        border-bottom: 1px solid var(--border-subtle);
      }

      .activity-item:last-child {
        padding-bottom: 0;
        border-bottom: none;
      }

      .activity-title {
        font-weight: 600;
        font-size: 0.86rem;
      }

      .activity-sub {
        font-size: 0.78rem;
        color: var(--text-secondary);
        margin-top: 0.14rem;
      }

      .activity-meta {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 0.28rem;
        flex-shrink: 0;
      }

      .activity-time {
        font-size: 0.72rem;
        color: var(--text-muted);
      }

      @media (max-width: 1180px) {
        .analytics-grid {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 1060px) {
        .dashboard-grid {
          grid-template-columns: 1fr;
        }
      }
    `
  ]
})
export class DashboardComponent implements OnInit {
  private readonly studentService = inject(StudentService);
  private readonly facultyService = inject(FacultyService);
  private readonly subjectService = inject(SubjectService);
  private readonly assignmentService = inject(AssignmentService);
  private readonly assessmentService = inject(AssessmentService);
  private readonly markService = inject(InternalMarkService);
  readonly guideService = inject(GuideService);

  private readonly circumference = 2 * Math.PI * 46;

  readonly loading = signal(false);
  readonly loadedOnce = signal(false);

  readonly students = signal<InternalStudent[]>([]);
  readonly faculties = signal<InternalFaculty[]>([]);
  readonly subjects = signal<InternalSubject[]>([]);
  readonly assignments = signal<FacultySubjectAssignment[]>([]);
  readonly assessments = signal<InternalAssessment[]>([]);
  readonly marks = signal<InternalMark[]>([]);

  readonly activeStudentsCount = computed(
    () => this.students().filter((s) => s.active).length
  );
  readonly activeFacultiesCount = computed(
    () => this.faculties().filter((f) => f.active).length
  );
  readonly facultyDepartmentsCount = computed(
    () => new Set(this.faculties().map((f) => f.departmentName)).size
  );
  readonly activeSubjectsCount = computed(
    () => this.subjects().filter((s) => s.active).length
  );
  readonly activeAssignmentsCount = computed(
    () => this.assignments().filter((a) => a.active).length
  );

  readonly draftCount = computed(
    () => this.assessments().filter((a) => a.status === 'DRAFT').length
  );
  readonly submittedCount = computed(
    () => this.assessments().filter((a) => a.status === 'SUBMITTED').length
  );
  readonly lockedCount = computed(
    () => this.assessments().filter((a) => a.status === 'LOCKED').length
  );

  readonly draftPct = computed(() => this.activeRatio(this.draftCount(), this.assessments().length));
  readonly submittedPct = computed(() =>
    this.activeRatio(this.submittedCount(), this.assessments().length)
  );
  readonly lockedPct = computed(() =>
    this.activeRatio(this.lockedCount(), this.assessments().length)
  );

  readonly presentMarksCount = computed(
    () => this.marks().filter((m) => m.attendanceStatus === 'PRESENT').length
  );
  readonly absentMarksCount = computed(
    () => this.marks().filter((m) => m.attendanceStatus === 'ABSENT').length
  );
  readonly attendanceRatePct = computed(() =>
    this.activeRatio(this.presentMarksCount(), this.marks().length)
  );

  readonly averageScorePct = computed(() => {
    const present = this.marks().filter(
      (m) => m.attendanceStatus === 'PRESENT' && m.marksObtained !== null && m.assessment?.maxMarks > 0
    );
    if (present.length === 0) return 0;
    const sumPct = present.reduce(
      (acc, m) => acc + ((m.marksObtained ?? 0) / m.assessment.maxMarks) * 100,
      0
    );
    return Math.round(sumPct / present.length);
  });

  readonly departmentStats = computed<DepartmentStat[]>(() => {
    const map = new Map<string, { students: number; faculty: number; subjects: number }>();
    const ensure = (dept: string) => {
      if (!map.has(dept)) map.set(dept, { students: 0, faculty: 0, subjects: 0 });
      return map.get(dept)!;
    };
    for (const s of this.students()) ensure(s.departmentName).students++;
    for (const f of this.faculties()) ensure(f.departmentName).faculty++;
    for (const sub of this.subjects()) ensure(sub.departmentName).subjects++;

    const list = Array.from(map.entries()).map(([name, counts]) => ({
      name,
      ...counts,
      total: counts.students + counts.faculty + counts.subjects,
      pct: 0
    }));
    const maxTotal = Math.max(1, ...list.map((d) => d.total));
    return list
      .map((d) => ({ ...d, pct: Math.round((d.total / maxTotal) * 100) }))
      .sort((a, b) => b.total - a.total);
  });

  readonly facultySummaries = computed<FacultyLoadSummary[]>(() => {
    const map = new Map<number, FacultyLoadSummary>();
    for (const item of this.assignments()) {
      const f = item.faculty;
      let entry = map.get(f.id);
      if (!entry) {
        entry = {
          facultyId: f.id,
          facultyName: f.facultyName,
          employeeNumber: f.employeeNumber,
          departmentName: f.departmentName,
          activeCount: 0,
          subjects: []
        };
        map.set(f.id, entry);
      }
      if (item.active) {
        entry.activeCount++;
        entry.subjects.push(item.subject.subjectCode);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.activeCount - a.activeCount);
  });

  readonly recentActivities = computed<ActivityItem[]>(() => {
    const studentMap = new Map(this.students().map((s) => [s.id, s]));
    const items: ActivityItem[] = [];

    for (const m of this.marks()) {
      const student = studentMap.get(m.studentId);
      const studentLabel = student
        ? `${student.studentName} (${student.registerNumber})`
        : `Student #${m.studentId}`;
      items.push({
        id: `mark-${m.id}`,
        title: `Marks recorded for ${studentLabel}`,
        subtitle: `${m.assessment.assessmentName} · ${
          m.attendanceStatus === 'ABSENT' ? 'ABSENT' : `${m.marksObtained ?? 0}/${m.assessment.maxMarks}`
        }`,
        timestamp: m.updatedAt || m.createdAt,
        badge: m.attendanceStatus,
        badgeClass: m.attendanceStatus === 'PRESENT' ? 'badge badge-success' : 'badge badge-danger'
      });
    }

    for (const a of this.assessments()) {
      const ts = a.lockedAt || a.submittedAt || a.createdAt;
      items.push({
        id: `assess-${a.id}`,
        title: a.assessmentName,
        subtitle: `${this.subjectLabel(a.subjectId)} · ${a.assessmentType} (Max ${a.maxMarks})`,
        timestamp: ts,
        badge: a.status,
        badgeClass:
          a.status === 'LOCKED'
            ? 'badge badge-success'
            : a.status === 'SUBMITTED'
              ? 'badge badge-info'
              : 'badge badge-warning'
      });
    }

    for (const asg of this.assignments()) {
      items.push({
        id: `asg-${asg.id}`,
        title: `${asg.faculty.facultyName} assigned ${asg.subject.subjectCode}`,
        subtitle: asg.subject.subjectName,
        timestamp: asg.assignedAt,
        badge: asg.active ? 'ASSIGNED' : 'INACTIVE',
        badgeClass: asg.active ? 'badge badge-primary' : 'badge badge-neutral'
      });
    }

    return items
      .filter((x) => Boolean(x.timestamp))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 8);
  });

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading.set(true);
    forkJoin({
      students: this.studentService.getAll(),
      faculties: this.facultyService.getAll(),
      subjects: this.subjectService.getAll(),
      assignments: this.assignmentService.getAll(),
      assessments: this.assessmentService.getAll(),
      marks: this.markService.getAll()
    }).subscribe({
      next: (res) => {
        this.students.set(res.students);
        this.faculties.set(res.faculties);
        this.subjects.set(res.subjects);
        this.assignments.set(res.assignments);
        this.assessments.set(res.assessments);
        this.marks.set(res.marks);
        this.loadedOnce.set(true);
        this.loading.set(false);
      },
      error: () => {
        this.loadedOnce.set(true);
        this.loading.set(false);
      }
    });
  }

  subjectLabel(subjectId: number): string {
    const subj = this.subjects().find((s) => s.id === subjectId);
    return subj ? `${subj.subjectCode} - ${subj.subjectName}` : `Subject #${subjectId}`;
  }

  yearLabel(academicYearId: number): string {
    return (
      ACADEMIC_YEAR_OPTIONS.find((y) => y.id === academicYearId)?.label || `AY #${academicYearId}`
    );
  }

  activeRatio(part: number, total: number): number {
    if (total === 0) return 0;
    return Math.round((part / total) * 100);
  }

  donutDash(part: number, total: number): string {
    if (total === 0 || part === 0) return `0 ${this.circumference}`;
    const len = (part / total) * this.circumference;
    return `${len} ${this.circumference - len}`;
  }

  donutOffset(precedingPart: number, total: number): number {
    if (total === 0) return 0;
    return (precedingPart / total) * this.circumference;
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
