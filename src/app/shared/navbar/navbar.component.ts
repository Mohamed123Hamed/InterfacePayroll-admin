import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    @if (auth.isAuthenticated()) {
      <nav class="navbar navbar-expand-lg navbar-dark bg-navy shadow-sm sticky-top">
        <div class="container">
          <a class="navbar-brand fw-bold d-flex align-items-center gap-2" [routerLink]="auth.isHr() ? '/employees' : ['/employees', auth.session()?.employeeId, 'payslip']">
            <span class="brand-badge"><i class="bi bi-building-check"></i></span>
            <span>Interface Payroll</span>
          </a>

          <div class="d-flex align-items-center gap-3 ms-auto">
            @if (auth.isHr()) {
              <a class="nav-link text-white-50 px-2" routerLink="/employees" routerLinkActive="text-white fw-semibold">
                <i class="bi bi-people me-1"></i>Employees
              </a>
              <a class="nav-link text-white-50 px-2" routerLink="/employees/new" routerLinkActive="text-white fw-semibold">
                <i class="bi bi-person-plus me-1"></i>Add Employee
              </a>
            } @else if (auth.session()?.employeeId; as empId) {
              <a class="nav-link text-white-50 px-2" [routerLink]="['/employees', empId, 'payslip']" routerLinkActive="text-white fw-semibold">
                <i class="bi bi-receipt me-1"></i>My Payslip
              </a>
            }

            <div class="vr bg-white opacity-25 d-none d-md-block"></div>

            <div class="d-flex align-items-center gap-2 text-white small">
              <span class="badge" [class.bg-primary]="auth.isHr()" [class.bg-info]="!auth.isHr()">
                {{ auth.session()?.role }}
              </span>
              <span class="d-none d-md-inline">{{ auth.session()?.fullName }}</span>
            </div>

            <button type="button" class="btn btn-outline-light btn-sm" (click)="auth.logout()">
              <i class="bi bi-box-arrow-right me-1"></i>Logout
            </button>
          </div>
        </div>
      </nav>
    }
  `
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
}
