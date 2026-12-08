import { Routes } from '@angular/router';
import { authGuard, hrGuard } from './core/guards/auth.guards';
import { LoginComponent } from './features/auth/login.component';
import { EmployeeListComponent } from './features/employees/employee-list.component';
import { EmployeeFormComponent } from './features/employees/employee-form.component';
import { EmployeeDetailComponent } from './features/employees/employee-detail.component';
import { PayslipViewComponent } from './features/payroll/payslip-view.component';
import { UserListComponent } from './features/users/user-list.component';
import { UserFormComponent } from './features/users/user-form.component';
import { RoleListComponent } from './features/roles/role-list.component';
import { RoleFormComponent } from './features/roles/role-form.component';
import { SystemSettingsComponent } from './features/settings/system-settings.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'users', component: UserListComponent, canActivate: [hrGuard] },
  { path: 'users/new', component: UserFormComponent, canActivate: [hrGuard] },
  { path: 'users/:id/edit', component: UserFormComponent, canActivate: [hrGuard] },
  { path: 'roles', component: RoleListComponent, canActivate: [hrGuard] },
  { path: 'roles/new', component: RoleFormComponent, canActivate: [hrGuard] },
  { path: 'roles/:id/edit', component: RoleFormComponent, canActivate: [hrGuard] },
  { path: 'settings', component: SystemSettingsComponent, canActivate: [hrGuard] },
  { path: 'employees', component: EmployeeListComponent, canActivate: [hrGuard] },
  { path: 'employees/new', component: EmployeeFormComponent, canActivate: [hrGuard] },
  { path: 'employees/:id', component: EmployeeDetailComponent, canActivate: [hrGuard] },
  { path: 'employees/:id/edit', component: EmployeeFormComponent, canActivate: [hrGuard] },
  { path: 'employees/:id/payslip', component: PayslipViewComponent, canActivate: [authGuard] },
  { path: '', pathMatch: 'full', redirectTo: 'employees' },
  { path: '**', redirectTo: 'employees' }
];
