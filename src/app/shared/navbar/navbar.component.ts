import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive],
  template: `
    @if (auth.isAuthenticated()) {
      @if (mobileOpen()) {
        <div class="position-fixed top-0 start-0 w-100 h-100 bg-black bg-opacity-50 d-lg-none" style="z-index: 1015" (click)="mobileOpen.set(false)"></div>
      }

      <aside class="app-sidebar" [class.collapsed]="collapsed()" [class.mobile-open]="mobileOpen()">
        <div class="sidebar-brand">
          <a
            class="d-flex align-items-center gap-2 text-decoration-none text-white"
            [routerLink]="auth.isHr() ? '/employees' : ['/employees', auth.session()?.employeeId, 'payslip']"
          >
            <span class="brand-logo-mark"><i class="bi bi-layers-fill"></i></span>
            @if (!collapsed()) {
              <div class="lh-1">
                <div class="fw-bold" style="font-size: 1rem;">Interface</div>
                <div style="font-size: 0.7rem; color: var(--text-secondary);">{{ auth.isHr() ? 'Payroll Admin' : 'Employee Portal' }}</div>
              </div>
            }
          </a>
          <button
            type="button"
            class="btn btn-sm text-secondary d-none d-lg-inline-flex p-1 border-0"
            title="Toggle Sidebar"
            (click)="collapsed.set(!collapsed())"
          >
            <i class="bi" [class.bi-list]="collapsed()" [class.bi-text-indent-right]="!collapsed()"></i>
          </button>
        </div>

        <div class="p-3 flex-grow-1 overflow-auto">
          @if (auth.isHr()) {
            <!-- User Settings Group (Lumina style) -->
            <div class="mb-3">
              @if (!collapsed()) {
                <button
                  type="button"
                  class="btn btn-sm w-100 d-flex align-items-center justify-content-between px-2 py-1 mb-1 border-0 text-start"
                  style="color: #cbd5e1; font-size: 0.8rem; font-weight: 600;"
                  (click)="userSettingsOpen.set(!userSettingsOpen())"
                >
                  <span class="d-flex align-items-center gap-2">
                    <i class="bi bi-person-gear text-secondary"></i>
                    <span>User Settings</span>
                  </span>
                  <i class="bi" [class.bi-chevron-up]="userSettingsOpen()" [class.bi-chevron-down]="!userSettingsOpen()"></i>
                </button>
              }

              @if (userSettingsOpen() || collapsed()) {
                <nav class="d-flex flex-column gap-1" [class.ps-2]="!collapsed()">
                  <a
                    class="sidebar-nav-item"
                    routerLink="/users"
                    routerLinkActive="active"
                    (click)="mobileOpen.set(false)"
                  >
                    <i class="bi bi-person-badge"></i>
                    @if (!collapsed()) { <span>Users</span> }
                  </a>
                  <a
                    class="sidebar-nav-item"
                    routerLink="/roles"
                    routerLinkActive="active"
                    (click)="mobileOpen.set(false)"
                  >
                    <i class="bi bi-shield-lock"></i>
                    @if (!collapsed()) { <span>Roles</span> }
                  </a>
                  <a
                    class="sidebar-nav-item"
                    routerLink="/settings"
                    routerLinkActive="active"
                    (click)="mobileOpen.set(false)"
                  >
                    <i class="bi bi-gear-fill"></i>
                    @if (!collapsed()) { <span>System Settings</span> }
                  </a>
                  <a
                    class="sidebar-nav-item"
                    routerLink="/audit-logs"
                    routerLinkActive="active"
                    (click)="mobileOpen.set(false)"
                  >
                    <i class="bi bi-clock-history"></i>
                    @if (!collapsed()) { <span>Audit Logs</span> }
                  </a>
                </nav>
              }
            </div>

            <!-- HR & Payroll Group -->
            <div>
              @if (!collapsed()) {
                <button
                  type="button"
                  class="btn btn-sm w-100 d-flex align-items-center justify-content-between px-2 py-1 mb-1 border-0 text-start"
                  style="color: #cbd5e1; font-size: 0.8rem; font-weight: 600;"
                  (click)="hrGroupOpen.set(!hrGroupOpen())"
                >
                  <span class="d-flex align-items-center gap-2">
                    <i class="bi bi-building text-secondary"></i>
                    <span>HR &amp; Payroll</span>
                  </span>
                  <i class="bi" [class.bi-chevron-up]="hrGroupOpen()" [class.bi-chevron-down]="!hrGroupOpen()"></i>
                </button>
              }

              @if (hrGroupOpen() || collapsed()) {
                <nav class="d-flex flex-column gap-1" [class.ps-2]="!collapsed()">
                  <a
                    class="sidebar-nav-item"
                    routerLink="/employees"
                    [routerLinkActiveOptions]="{ exact: true }"
                    routerLinkActive="active"
                    (click)="mobileOpen.set(false)"
                  >
                    <i class="bi bi-people-fill"></i>
                    @if (!collapsed()) { <span>Employees</span> }
                  </a>
                  <a
                    class="sidebar-nav-item"
                    routerLink="/employees/new"
                    routerLinkActive="active"
                    (click)="mobileOpen.set(false)"
                  >
                    <i class="bi bi-person-plus-fill"></i>
                    @if (!collapsed()) { <span>Add Employee</span> }
                  </a>
                </nav>
              }
            </div>
          } @else if (auth.session()?.employeeId; as empId) {
            <nav class="d-flex flex-column gap-1">
              <a
                class="sidebar-nav-item"
                [routerLink]="['/employees', empId, 'payslip']"
                routerLinkActive="active"
                (click)="mobileOpen.set(false)"
              >
                <i class="bi bi-receipt-cutoff"></i>
                @if (!collapsed()) { <span>My Payslip</span> }
              </a>
            </nav>
          }
        </div>

        <!-- User Profile Footer -->
        <div class="p-3 border-top" style="border-color: var(--border-subtle) !important;">
          @if (!collapsed()) {
            <div class="d-flex align-items-center gap-2 mb-3 px-1">
              <div class="avatar-circle">{{ initials() }}</div>
              <div class="min-w-0 flex-grow-1">
                <div class="text-white fw-semibold text-truncate" style="font-size: 0.85rem;">
                  {{ auth.session()?.fullName }}
                </div>
                <span
                  class="badge rounded-pill"
                  style="font-size: 0.68rem;"
                  [class.bg-primary]="auth.isHr()"
                  [class.bg-info]="!auth.isHr()"
                  [class.text-dark]="!auth.isHr()"
                >
                  {{ auth.session()?.role }}
                </span>
              </div>
            </div>
          }
          <button
            type="button"
            class="btn btn-dark-ghost btn-sm w-100 d-flex align-items-center justify-content-center gap-2"
            (click)="auth.logout()"
          >
            <i class="bi bi-box-arrow-right"></i>
            @if (!collapsed()) { <span>Sign Out</span> }
          </button>
        </div>
      </aside>
    }
  `
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  readonly collapsed = signal(false);
  readonly mobileOpen = signal(false);
  readonly userSettingsOpen = signal(true);
  readonly hrGroupOpen = signal(true);

  toggleMobile(): void {
    this.mobileOpen.update((v) => !v);
  }

  initials(): string {
    const name = this.auth.session()?.fullName ?? 'U';
    return name
      .split(' ')
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');
  }
}
