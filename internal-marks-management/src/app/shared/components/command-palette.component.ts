import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { AssessmentService } from '../../core/services/assessment.service';
import { FacultyService } from '../../core/services/faculty.service';
import { GuideService } from '../../core/services/guide.service';
import { StudentService } from '../../core/services/student.service';
import { SubjectService } from '../../core/services/subject.service';
import {
  InternalAssessment,
  InternalFaculty,
  InternalStudent,
  InternalSubject
} from '../models/erp.models';

interface PaletteItem {
  id: string;
  category: 'Navigation' | 'Student' | 'Faculty' | 'Subject' | 'Assessment';
  title: string;
  subtitle: string;
  route: string;
  queryParams?: Record<string, string | number>;
}

@Component({
  selector: 'app-command-palette',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (guideService.commandPaletteOpen()) {
      <div class="modal-backdrop" (click)="close()">
        <div class="palette-box" (click)="$event.stopPropagation()">
          <div class="palette-search">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              class="palette-input"
              placeholder="Jump to a module, or search students, faculty, subjects, assessments..."
              [ngModel]="query()"
              (ngModelChange)="query.set($event)"
              autofocus
            />
            <span class="kbd-chip">ESC</span>
          </div>

          <div class="palette-results">
            @if (loading()) {
              <div class="loading-state" style="padding: 1.5rem;">
                <span class="spinner"></span>
                <span>Searching live campus directory...</span>
              </div>
            } @else if (filteredItems().length === 0) {
              <div class="empty-state" style="padding: 2rem;">
                <div class="cell-primary">No matching records or modules</div>
                <p class="cell-secondary">Try searching a student register number, subject code, or module name.</p>
              </div>
            } @else {
              @for (item of filteredItems().slice(0, 14); track item.id) {
                <button type="button" class="palette-row" (click)="navigate(item)">
                  <div>
                    <div class="cell-primary">{{ item.title }}</div>
                    <div class="cell-secondary">{{ item.subtitle }}</div>
                  </div>
                  <span class="badge badge-neutral">{{ item.category }}</span>
                </button>
              }
            }
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .palette-box {
        width: 100%;
        max-width: 620px;
        background: var(--bg-surface);
        backdrop-filter: var(--glass-blur-heavy);
        -webkit-backdrop-filter: var(--glass-blur-heavy);
        border: 1px solid var(--border-strong);
        border-radius: 18px;
        box-shadow: var(--shadow-modal);
        overflow: hidden;
        animation: slideUp 0.16s ease;
      }

      .palette-search {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.95rem 1.2rem;
        border-bottom: 1px solid var(--border-subtle);
        color: var(--text-muted);
      }

      .palette-input {
        flex: 1;
        border: none;
        background: transparent;
        color: var(--text-primary);
        outline: none;
        font-size: 0.96rem;
      }

      .kbd-chip {
        font-size: 0.7rem;
        font-weight: 700;
        padding: 0.18rem 0.45rem;
        border-radius: 6px;
        background: var(--bg-surface-elevated);
        border: 1px solid var(--border-subtle);
        color: var(--text-muted);
      }

      .palette-results {
        max-height: 410px;
        overflow-y: auto;
        padding: 0.5rem;
      }

      .palette-row {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        text-align: left;
        padding: 0.72rem 0.9rem;
        border: none;
        border-radius: 10px;
        background: transparent;
        color: var(--text-primary);
        cursor: pointer;
      }

      .palette-row:hover {
        background: var(--bg-surface-hover);
      }
    `
  ]
})
export class CommandPaletteComponent implements OnInit {
  readonly guideService = inject(GuideService);
  private readonly router = inject(Router);
  private readonly studentService = inject(StudentService);
  private readonly facultyService = inject(FacultyService);
  private readonly subjectService = inject(SubjectService);
  private readonly assessmentService = inject(AssessmentService);

  readonly query = signal('');
  readonly loading = signal(false);

  private readonly students = signal<InternalStudent[]>([]);
  private readonly faculties = signal<InternalFaculty[]>([]);
  private readonly subjects = signal<InternalSubject[]>([]);
  private readonly assessments = signal<InternalAssessment[]>([]);

  private readonly navItems: PaletteItem[] = [
    {
      id: 'nav-dash',
      category: 'Navigation',
      title: 'Dashboard Overview',
      subtitle: 'Campus KPIs, assessment lifecycle charts & guided setup',
      route: '/dashboard'
    },
    {
      id: 'nav-stu',
      category: 'Navigation',
      title: 'Student Directory',
      subtitle: 'Add, edit, bulk-import, or activate/deactivate students',
      route: '/students'
    },
    {
      id: 'nav-fac',
      category: 'Navigation',
      title: 'Faculty Management',
      subtitle: 'Manage faculty profiles and departments',
      route: '/faculty'
    },
    {
      id: 'nav-sub',
      category: 'Navigation',
      title: 'Subjects Curriculum',
      subtitle: 'Configure subject codes, credits, and max marks',
      route: '/subjects'
    },
    {
      id: 'nav-asg',
      category: 'Navigation',
      title: 'Faculty–Subject Assignments',
      subtitle: 'Assign subjects to active faculty members',
      route: '/assignments'
    },
    {
      id: 'nav-assess',
      category: 'Navigation',
      title: 'Internal Assessments',
      subtitle: 'Create exams and manage DRAFT -> SUBMITTED -> LOCKED workflow',
      route: '/assessments'
    },
    {
      id: 'nav-marks',
      category: 'Navigation',
      title: 'Enter Internal Marks',
      subtitle: 'Step-by-step marks entry, bulk sheet, and edits',
      route: '/internal-marks'
    },
    {
      id: 'nav-audit',
      category: 'Navigation',
      title: 'Audit History Log',
      subtitle: 'Track every mark & attendance modification',
      route: '/audit-history'
    }
  ];

  readonly allItems = computed<PaletteItem[]>(() => [
    ...this.navItems,
    ...this.students().map((s) => ({
      id: `stu-${s.id}`,
      category: 'Student' as const,
      title: `${s.studentName} (${s.registerNumber})`,
      subtitle: `${s.departmentName} · Year ${s.currentYear} · Sem ${s.semester}`,
      route: '/students'
    })),
    ...this.faculties().map((f) => ({
      id: `fac-${f.id}`,
      category: 'Faculty' as const,
      title: `${f.facultyName} (${f.employeeNumber})`,
      subtitle: `${f.departmentName} · ${f.designation || 'Faculty'}`,
      route: '/faculty'
    })),
    ...this.subjects().map((sub) => ({
      id: `sub-${sub.id}`,
      category: 'Subject' as const,
      title: `${sub.subjectCode} - ${sub.subjectName}`,
      subtitle: `${sub.departmentName} · Sem ${sub.semester} · Max ${sub.maxMarks}`,
      route: '/subjects'
    })),
    ...this.assessments().map((a) => ({
      id: `assess-${a.id}`,
      category: 'Assessment' as const,
      title: `${a.assessmentName} (${a.status})`,
      subtitle: `${a.assessmentType} · Sem ${a.semesterId} · Max ${a.maxMarks}`,
      route: '/internal-marks',
      queryParams: { assessmentId: a.id }
    }))
  ]);

  readonly filteredItems = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.navItems;
    return this.allItems().filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.subtitle.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.loadIndex();
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (this.guideService.commandPaletteOpen()) {
        this.close();
      } else {
        this.guideService.openCommandPalette();
        this.loadIndex();
      }
    } else if (event.key === 'Escape' && this.guideService.commandPaletteOpen()) {
      this.close();
    }
  }

  loadIndex(): void {
    this.loading.set(true);
    forkJoin({
      students: this.studentService.getAll().pipe(catchError(() => of([]))),
      faculties: this.facultyService.getAll().pipe(catchError(() => of([]))),
      subjects: this.subjectService.getAll().pipe(catchError(() => of([]))),
      assessments: this.assessmentService.getAll().pipe(catchError(() => of([])))
    }).subscribe({
      next: (res) => {
        this.students.set(res.students);
        this.faculties.set(res.faculties);
        this.subjects.set(res.subjects);
        this.assessments.set(res.assessments);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  navigate(item: PaletteItem): void {
    this.close();
    this.router.navigate([item.route], { queryParams: item.queryParams });
  }

  close(): void {
    this.query.set('');
    this.guideService.closeCommandPalette();
  }
}
