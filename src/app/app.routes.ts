import { Routes } from '@angular/router';
import { authGuard, hrGuard } from './core/guards/auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent)
  },
  {
    path: 'users',
    canActivate: [hrGuard],
    loadComponent: () => import('./features/users/user-list.component').then((m) => m.UserListComponent)
  },
  {
    path: 'users/new',
    canActivate: [hrGuard],
    loadComponent: () => import('./features/users/user-form.component').then((m) => m.UserFormComponent)
  },
  {
    path: 'users/:id',
    canActivate: [hrGuard],
    loadComponent: () => import('./features/users/user-detail.component').then((m) => m.UserDetailComponent)
  },
  {
    path: 'users/:id/edit',
    canActivate: [hrGuard],
    loadComponent: () => import('./features/users/user-form.component').then((m) => m.UserFormComponent)
  },
  {
    path: 'roles',
    canActivate: [hrGuard],
    loadComponent: () => import('./features/roles/role-list.component').then((m) => m.RoleListComponent)
  },
  {
    path: 'roles/new',
    canActivate: [hrGuard],
    loadComponent: () => import('./features/roles/role-form.component').then((m) => m.RoleFormComponent)
  },
  {
    path: 'roles/:id',
    canActivate: [hrGuard],
    loadComponent: () => import('./features/roles/role-detail.component').then((m) => m.RoleDetailComponent)
  },
  {
    path: 'roles/:id/edit',
    canActivate: [hrGuard],
    loadComponent: () => import('./features/roles/role-form.component').then((m) => m.RoleFormComponent)
  },
  {
    path: 'settings',
    canActivate: [hrGuard],
    loadComponent: () => import('./features/settings/system-settings.component').then((m) => m.SystemSettingsComponent)
  },
  {
    path: 'audit-logs',
    canActivate: [hrGuard],
    loadComponent: () => import('./features/audit/audit-log-list.component').then((m) => m.AuditLogListComponent)
  },
  {
    path: 'employees',
    canActivate: [hrGuard],
    loadComponent: () => import('./features/employees/employee-list.component').then((m) => m.EmployeeListComponent)
  },
  {
    path: 'employees/new',
    canActivate: [hrGuard],
    loadComponent: () => import('./features/employees/employee-form.component').then((m) => m.EmployeeFormComponent)
  },
  {
    path: 'employees/:id',
    canActivate: [hrGuard],
    loadComponent: () => import('./features/employees/employee-detail.component').then((m) => m.EmployeeDetailComponent)
  },
  {
    path: 'employees/:id/edit',
    canActivate: [hrGuard],
    loadComponent: () => import('./features/employees/employee-form.component').then((m) => m.EmployeeFormComponent)
  },
  {
    path: 'employees/:id/payslip',
    canActivate: [authGuard],
    loadComponent: () => import('./features/payroll/payslip-view.component').then((m) => m.PayslipViewComponent)
  },
  { path: '', pathMatch: 'full', redirectTo: 'employees' },
  { path: '**', redirectTo: 'employees' }
];
