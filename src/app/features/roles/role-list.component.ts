import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RolesService } from '../../core/services/admin.service';
import { parseApiError } from '../../core/services/api-error.util';
import { ParsedApiError, RoleItem } from '../../core/models/api.models';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';

@Component({
  selector: 'app-role-list',
  standalone: true,
  imports: [RouterLink, ErrorAlertComponent],
  template: `
    <div>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="d-flex align-items-center gap-3">
          <div class="page-icon-tile"><i class="bi bi-shield-lock-fill"></i></div>
          <div>
            <h1 class="h4 fw-bold text-white mb-0">Roles &amp; Permissions</h1>
            <p class="small mb-0" style="color: var(--text-secondary);">Configure role-based access control (RBAC) policies.</p>
          </div>
        </div>

        <a routerLink="/roles/new" class="btn btn-primary d-inline-flex align-items-center gap-2 px-3 py-2">
          <i class="bi bi-plus-lg"></i>
          <span>Add Role</span>
        </a>
      </div>

      <app-error-alert [error]="apiError()" />

      @if (loading()) {
        <div class="dark-card p-5 text-center" style="color: var(--text-secondary);">
          <div class="spinner-border spinner-border-sm text-primary me-2"></div>Loading roles...
        </div>
      } @else {
        <div class="row g-4">
          @for (role of roles(); track role.id) {
            <div class="col-lg-6">
              <div class="dark-card p-4 h-100 d-flex flex-column">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <h2 class="h5 fw-bold text-white mb-1">{{ role.name }}</h2>
                    <p class="small mb-0" style="color: var(--text-secondary);">{{ role.description }}</p>
                  </div>
                  <a [routerLink]="['/roles', role.id, 'edit']" class="btn btn-dark-ghost btn-sm px-3">
                    <i class="bi bi-sliders me-1"></i>Edit
                  </a>
                </div>

                <div class="mt-3 pt-3 border-top" style="border-color: var(--border-subtle) !important;">
                  <div class="small fw-semibold mb-2 text-light">
                    Assigned Permissions ({{ role.permissions.length }})
                  </div>
                  <div class="d-flex flex-wrap gap-2">
                    @for (perm of role.permissions; track perm) {
                      <span class="status-pill pill-dept py-1 px-2" style="font-size: 0.74rem;">
                        <i class="bi bi-key"></i>{{ perm }}
                      </span>
                    }
                  </div>
                </div>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `
})
export class RoleListComponent implements OnInit {
  private readonly rolesService = inject(RolesService);

  readonly roles = signal<RoleItem[]>([]);
  readonly loading = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);

  ngOnInit(): void {
    this.loading.set(true);
    this.rolesService.getAll().subscribe({
      next: (r) => {
        this.roles.set(r);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }
}
