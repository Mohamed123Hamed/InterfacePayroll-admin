import { Component, ViewChild, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { NavbarComponent } from './shared/navbar/navbar.component';
import { ToastContainerComponent } from './shared/toast/toast-container.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, ToastContainerComponent],
  template: `
    <app-toast-container />
    @if (auth.isAuthenticated()) {
      <div class="app-shell">
        <app-navbar #sidebar />

        <div class="app-main">
          <header class="app-topbar">
            <div class="d-flex align-items-center gap-3">
              <button
                type="button"
                class="btn btn-dark-ghost btn-sm d-lg-none"
                (click)="sidebar.toggleMobile()"
              >
                <i class="bi bi-list fs-5"></i>
              </button>
              <div class="d-flex align-items-center gap-2 small" style="color: #94a3b8;">
                <i class="bi bi-house-door"></i>
                <span>/</span>
                <span>Interface HR</span>
                <span>/</span>
                <span class="text-white fw-medium">{{ auth.isHr() ? 'Employee Management' : 'My Payslip' }}</span>
              </div>
            </div>

            <div class="d-flex align-items-center gap-3">
              <span class="small d-none d-md-inline" style="color: #94a3b8;">
                {{ auth.session()?.email }}
              </span>
              <span
                class="status-pill"
                [class.pill-dept]="auth.isHr()"
                [class.pill-active]="!auth.isHr()"
              >
                <i class="bi bi-shield-check"></i>{{ auth.session()?.role }}
              </span>
            </div>
          </header>

          <main class="app-content">
            <router-outlet />
          </main>

          <footer class="px-4 py-3 border-top d-flex justify-content-between align-items-center small no-print" style="border-color: var(--border-subtle) !important; color: #64748b;">
            <span>Interface Payroll System &copy; 2026</span>
            <span>.NET 10 Clean Architecture &middot; Angular 20</span>
          </footer>
        </div>
      </div>
    } @else {
      <router-outlet />
    }
  `
})
export class App {
  readonly auth = inject(AuthService);
  @ViewChild('sidebar') sidebar?: NavbarComponent;
}
