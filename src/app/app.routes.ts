import { Routes } from '@angular/router';
import { authGuard, hrGuard } from './core/guards/auth.guards';
import { LoginComponent } from './features/auth/login.component';
import { EmployeeListComponent } from './features/employees/employee-list.component';
import { EmployeeFormComponent } from './features/employees/employee-form.component';
import { EmployeeDetailComponent } from './features/employees/employee-detail.component';
import { PayslipViewComponent } from './features/payroll/payslip-view.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'employees', component: EmployeeListComponent, canActivate: [hrGuard] },
  { path: 'employees/new', component: EmployeeFormComponent, canActivate: [hrGuard] },
  { path: 'employees/:id', component: EmployeeDetailComponent, canActivate: [hrGuard] },
  { path: 'employees/:id/edit', component: EmployeeFormComponent, canActivate: [hrGuard] },
  { path: 'employees/:id/payslip', component: PayslipViewComponent, canActivate: [authGuard] },
  { path: '', pathMatch: 'full', redirectTo: 'employees' },
  { path: '**', redirectTo: 'employees' }
];
