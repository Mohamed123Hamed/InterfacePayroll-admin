import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ParsedApiError, UserItem } from '../../core/models/api.models';
import { UsersService } from '../../core/services/admin.service';
import { parseApiError } from '../../core/services/api-error.util';
import { AuditTimelineComponent } from '../../shared/audit-timeline/audit-timeline.component';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';

@Component({
  selector: 'app-user-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, ErrorAlertComponent, AuditTimelineComponent],
  template: `
    <div class="mx-auto" style="max-width: 980px;">
      <!-- Header -->
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="d-flex align-items-center gap-3">
          <div class="page-icon-tile">
            <i class="bi bi-person-badge-fill"></i>
          </div>
          <div>
            <div class="d-flex align-items-center gap-2">
              <h1 class="h4 fw-bold text-white mb-0">
                {{ user()?.fullName || 'User Details' }}
              </h1>
              @if (user(); as u) {
                <span
                  class="status-pill"
                  [class.pill-dept]="u.role === 'HR'"
                  [class.pill-active]="u.role !== 'HR' && u.role !== 'Unassigned'"
                  [class.pill-inactive]="u.role === 'Unassigned'"
                >
                  <i class="bi" [class.bi-shield-check]="u.role !== 'Unassigned'" [class.bi-shield-slash]="u.role === 'Unassigned'"></i>
                  {{ u.role }}
                </span>
              }
            </div>
            <p class="small mb-0" style="color: var(--text-secondary);">
              User account summary, assigned role, and full activity audit trail.
            </p>
          </div>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2">
          @if (user(); as u) {
            @if (u.employeeId) {
              <a [routerLink]="['/employees', u.employeeId]" class="btn btn-emerald-soft btn-sm px-3 py-2">
                <i class="bi bi-person-vcard me-1"></i>Linked Employee
              </a>
            }
            <a [routerLink]="['/users', u.id, 'edit']" class="btn btn-primary btn-sm px-3 py-2">
              <i class="bi bi-pencil-square me-1"></i>Edit User
            </a>
          }
          <a routerLink="/users" class="btn btn-dark-ghost btn-sm px-3 py-2">
            <i class="bi bi-arrow-left me-1"></i>Back to Users
          </a>
        </div>
      </div>

      <app-error-alert [error]="apiError()" />

      @if (loading()) {
        <div class="dark-card p-5 text-center" style="color: var(--text-secondary);">
          <div class="spinner-border spinner-border-sm text-primary me-2"></div>
          Loading user details...
        </div>
      } @else if (user(); as u) {
        <div class="dark-card p-4 mb-4">
          <div class="text-uppercase fw-semibold small mb-4" style="color: #818cf8; letter-spacing: 0.06em;">
            Account Information
          </div>

          <div class="row g-3">
            <div class="col-md-6">
              <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                <span class="small" style="color: var(--text-secondary);">Full Name</span>
                <span class="fw-semibold text-white">{{ u.fullName }}</span>
              </div>
            </div>
            <div class="col-md-6">
              <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                <span class="small" style="color: var(--text-secondary);">Email Address</span>
                <span class="text-light">{{ u.email }}</span>
              </div>
            </div>
            <div class="col-md-6">
              <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                <span class="small" style="color: var(--text-secondary);">Assigned Role</span>
                <span class="fw-medium text-light">{{ u.role }}</span>
              </div>
            </div>
            <div class="col-md-6">
              <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                <span class="small" style="color: var(--text-secondary);">Created At</span>
                <span class="small text-light">{{ u.createdAtUtc | date: 'medium' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Audit Log Directly Underneath -->
        <app-audit-timeline entityName="User" [entityId]="u.id" title="User Audit Log" anchorId="audit-log" />
      }
    </div>
  `
})
export class UserDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly usersService = inject(UsersService);

  readonly user = signal<UserItem | null>(null);
  readonly loading = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);

  private scrollToAudit = false;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.scrollToAudit = this.route.snapshot.queryParamMap.get('tab') === 'audit';

    if (id) {
      this.loading.set(true);
      this.usersService.getById(id).subscribe({
        next: (u) => {
          this.user.set(u);
          this.loading.set(false);
          if (this.scrollToAudit) {
            setTimeout(() => {
              document.getElementById('audit-log')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 120);
          }
        },
        error: (err) => {
          this.loading.set(false);
          this.apiError.set(parseApiError(err));
        }
      });
    }
  }
}
