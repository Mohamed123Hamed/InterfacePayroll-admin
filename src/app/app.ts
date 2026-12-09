import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { AuthService } from './core/services/auth.service';
import { ThemeService } from './core/services/theme.service';
import { NavbarComponent } from './shared/navbar/navbar.component';
import { ToastContainerComponent } from './shared/toast/toast-container.component';

@Component({
  selector: 'app-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, NavbarComponent, ToastContainerComponent],
  template: `
    <app-toast-container />
    @if (auth.isAuthenticated()) {
      <div class="app-shell">
        <app-navbar />

        <div class="app-main">
          <header class="app-topbar">
            <div class="d-flex align-items-center gap-3">
              <button
                type="button"
                class="btn btn-dark-ghost btn-sm d-lg-none"
                (click)="sidebarRef()?.toggleMobile()"
              >
                <i class="bi bi-list fs-5"></i>
              </button>
              <div class="d-flex align-items-center gap-2 small" style="color: var(--text-secondary);">
                <i class="bi bi-house-door"></i>
                <span>/</span>
                <span>{{ auth.isHr() ? 'Interface HR' : 'Employee Portal' }}</span>
                <span>/</span>
                <span class="text-white fw-medium">{{ currentPageTitle() }}</span>
              </div>
            </div>

            <div class="d-flex align-items-center gap-2 gap-md-3">
              <button
                type="button"
                class="btn btn-dark-ghost btn-sm d-inline-flex align-items-center gap-2 px-2 px-md-3"
                [title]="theme.isDark() ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
                (click)="theme.toggle()"
              >
                <i class="bi" [class.bi-sun-fill]="theme.isDark()" [class.text-warning]="theme.isDark()" [class.bi-moon-stars-fill]="!theme.isDark()" [class.text-primary]="!theme.isDark()"></i>
                <span class="d-none d-md-inline small">{{ theme.isDark() ? 'Light' : 'Dark' }}</span>
              </button>

              <span class="small d-none d-lg-inline" style="color: var(--text-secondary);">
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

          <footer class="px-4 py-3 border-top d-flex justify-content-between align-items-center small no-print" style="border-color: var(--border-subtle) !important; color: var(--text-muted);">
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
  readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly currentPageTitle = signal('Employees');
  readonly sidebarRef = viewChild(NavbarComponent);

  constructor() {
    this.updateTitle(this.router.url);
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((e) => this.updateTitle(e.urlAfterRedirects));
  }

  private updateTitle(url: string): void {
    if (url.includes('/payslip')) this.currentPageTitle.set('Monthly Payslip');
    else if (url.includes('/employees/new')) this.currentPageTitle.set('Add Employee');
    else if (url.includes('/employees/') && url.includes('/edit')) this.currentPageTitle.set('Edit Employee');
    else if (/\/employees\/[0-9a-f-]+/i.test(url)) this.currentPageTitle.set('Employee Details');
    else if (url.includes('/users/new')) this.currentPageTitle.set('Add User');
    else if (url.includes('/users/') && url.includes('/edit')) this.currentPageTitle.set('Edit User');
    else if (/\/users\/[0-9a-f-]+/i.test(url)) this.currentPageTitle.set('User Details');
    else if (url.includes('/users')) this.currentPageTitle.set('Users');
    else if (url.includes('/roles/new')) this.currentPageTitle.set('Create Role');
    else if (url.includes('/roles/') && url.includes('/edit')) this.currentPageTitle.set('Edit Role');
    else if (/\/roles\/[0-9a-f-]+/i.test(url)) this.currentPageTitle.set('Role Details');
    else if (url.includes('/roles')) this.currentPageTitle.set('Roles & Permissions');
    else if (url.includes('/settings')) this.currentPageTitle.set('System Settings');
    else if (url.includes('/audit-logs')) this.currentPageTitle.set('System Audit Logs');
    else this.currentPageTitle.set('Employees');
  }
}
