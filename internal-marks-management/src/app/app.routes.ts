import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { DashboardLayoutComponent } from './layout/dashboard-layout/dashboard-layout.component';

export const routes: Routes = [
  {
    path: '',
    component: DashboardLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        data: { title: 'Dashboard' },
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent)
      },
      {
        path: 'students',
        data: { title: 'Students' },
        loadComponent: () =>
          import('./features/students/students.component').then((m) => m.StudentsComponent)
      },
      {
        path: 'faculty',
        data: { title: 'Faculty' },
        loadComponent: () =>
          import('./features/faculty/faculty.component').then((m) => m.FacultyComponent)
      },
      {
        path: 'subjects',
        data: { title: 'Subjects' },
        loadComponent: () =>
          import('./features/subjects/subjects.component').then((m) => m.SubjectsComponent)
      },
      {
        path: 'assignments',
        data: { title: 'Faculty–Subject Assignments' },
        loadComponent: () =>
          import('./features/assignments/assignments.component').then((m) => m.AssignmentsComponent)
      },
      {
        path: 'assessments',
        data: { title: 'Internal Assessments' },
        loadComponent: () =>
          import('./features/assessments/assessments.component').then((m) => m.AssessmentsComponent)
      },
      {
        path: 'internal-marks',
        data: { title: 'Internal Marks' },
        loadComponent: () =>
          import('./features/internal-marks/internal-marks.component').then(
            (m) => m.InternalMarksComponent
          )
      },
      {
        path: 'audit-history',
        data: { title: 'Audit History' },
        loadComponent: () =>
          import('./features/audit-history/audit-history.component').then(
            (m) => m.AuditHistoryComponent
          )
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
