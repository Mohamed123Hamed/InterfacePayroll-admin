import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ParsedApiError, RoleItem } from '../../core/models/api.models';
import { RolesService } from '../../core/services/admin.service';
import { parseApiError } from '../../core/services/api-error.util';
import { AuditTimelineComponent } from '../../shared/audit-timeline/audit-timeline.component';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';

@Component({
  selector: 'app-role-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, ErrorAlertComponent, AuditTimelineComponent],
  template: `
    <div class="mx-auto" style="max-width: 980px;">
      <!-- Header -->
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="d-flex align-items-center gap-3">
          <div class="page-icon-tile">
            <i class="bi bi-shield-lock-fill"></i>
          </div>
          <div>
            <div class="d-flex align-items-center gap-2">
              <h1 class="h4 fw-bold text-white mb-0">
                {{ role()?.name || 'Role Details' }}
              </h1>
              @if (role(); as r) {
                <span class="status-pill" [class.pill-dept]="r.name === 'HR'" [class.pill-active]="r.name !== 'HR'">
                  <i class="bi bi-shield-check"></i>{{ r.permissions.length }} Permissions
                </span>
              }
            </div>
            <p class="small mb-0" style="color: var(--text-secondary);">
              Role overview, assigned RBAC permissions, and full audit history.
            </p>
          </div>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2">
          @if (role(); as r) {
            <a [routerLink]="['/roles', r.id, 'edit']" class="btn btn-primary btn-sm px-3 py-2">
              <i class="bi bi-sliders me-1"></i>Edit Role
            </a>
          }
          <a routerLink="/roles" class="btn btn-dark-ghost btn-sm px-3 py-2">
            <i class="bi bi-arrow-left me-1"></i>Back to Roles
          </a>
        </div>
      </div>

      <app-error-alert [error]="apiError()" />

      @if (loading()) {
        <div class="dark-card p-5 text-center" style="color: var(--text-secondary);">
          <div class="spinner-border spinner-border-sm text-primary me-2"></div>
          Loading role details...
        </div>
      } @else if (role(); as r) {
        <div class="row g-4 mb-4">
          <!-- Role Information -->
          <div class="col-lg-5">
            <div class="dark-card p-4 h-100">
              <div class="text-uppercase fw-semibold small mb-4" style="color: #818cf8; letter-spacing: 0.06em;">
                Role Information
              </div>

              <div class="d-flex flex-column gap-3">
                <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                  <span class="small" style="color: var(--text-secondary);">Role Name</span>
                  <span class="fw-semibold text-white">{{ r.name }}</span>
                </div>
                <div class="border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                  <div class="small mb-1" style="color: var(--text-secondary);">Description</div>
                  <div class="text-light small">{{ r.description }}</div>
                </div>
                <div class="d-flex justify-content-between">
                  <span class="small" style="color: var(--text-secondary);">Created At</span>
                  <span class="small text-light">{{ r.createdAtUtc | date: 'medium' }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Assigned Permissions -->
          <div class="col-lg-7">
            <div class="dark-card p-4 h-100">
              <div class="d-flex justify-content-between align-items-center mb-4">
                <div class="text-uppercase fw-semibold small" style="color: #34d399; letter-spacing: 0.06em;">
                  Assigned Permissions
                </div>
                <span class="badge bg-dark border border-secondary text-info">{{ r.permissions.length }}</span>
              </div>

              @if (r.permissions.length === 0) {
                <div class="text-center py-4 small" style="color: var(--text-secondary);">
                  No permissions assigned to this role yet.
                </div>
              } @else {
                <div class="row g-2">
                  @for (perm of r.permissions; track perm) {
                    <div class="col-sm-6">
                      <div
                        class="d-flex align-items-center gap-2 p-2 px-3 rounded-3"
                        style="background: var(--bg-surface-2); border: 1px solid var(--border-subtle);"
                      >
                        <i class="bi bi-check-circle-fill text-success"></i>
                        <span class="small fw-medium text-light">{{ perm }}</span>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Audit Log Directly Underneath -->
        <app-audit-timeline entityName="Role" [entityId]="r.id" title="Role Audit Log" anchorId="audit-log" />
      }
    </div>
  `
})
export class RoleDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly rolesService = inject(RolesService);

  readonly role = signal<RoleItem | null>(null);
  readonly loading = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);

  private scrollToAudit = false;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.scrollToAudit = this.route.snapshot.queryParamMap.get('tab') === 'audit';

    if (id) {
      this.loading.set(true);
      this.rolesService.getById(id).subscribe({
        next: (r) => {
          this.role.set(r);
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
