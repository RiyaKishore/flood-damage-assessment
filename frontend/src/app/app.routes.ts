import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'assessments', pathMatch: 'full' },
  {
    path: 'assessments',
    loadComponent: () =>
      import('./features/assessment-list/assessment-list.component').then(m => m.AssessmentListComponent)
  },
  {
    path: 'assessments/new',
    loadComponent: () =>
      import('./features/assessment-form/assessment-form.component').then(m => m.AssessmentFormComponent)
  },
  {
    path: 'assessments/:id/edit',
    loadComponent: () =>
      import('./features/assessment-form/assessment-form.component').then(m => m.AssessmentFormComponent)
  },
  {
    path: 'assessments/:id',
    loadComponent: () =>
      import('./features/assessment-detail/assessment-detail.component').then(m => m.AssessmentDetailComponent)
  },
  {
    path: 'server-records',
    loadComponent: () =>
      import('./features/server-records/server-records.component').then(m => m.ServerRecordsComponent)
  },
  { path: '**', redirectTo: 'assessments' }
];
