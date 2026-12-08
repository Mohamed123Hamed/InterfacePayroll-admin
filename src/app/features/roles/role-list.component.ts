import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RolesService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { parseApiError } from '../../core/services/api-error.util';
import { ParsedApiError, RoleItem } from '../../core/models/api.models';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';

@Component({
  selector: 'app-role-list',
  standalone: true,
  imports: [ReactiveFormsModule, ErrorAlertComponent],
  template: `
    <div>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="d-flex align-items-center gap-3">
          <div class="page-icon-tile"><i class="bi bi-shield-lock-fill"></i></div>
          <div>
            <h1 class="h4 fw-bold text-white mb-0">Roles &amp; Permissions</h1>
            <p class="small mb-0" style="color: #94a3b8;">Configure role-based access control (RBAC) policies.</p>
          </div>
        </div>

        <button type="button" class="btn btn-primary d-inline-flex align-items-center gap-2 px-3 py-2" (click)="openModal(null)">
          <i class="bi bi-plus-lg"></i>
          <span>Add Role</span>
        </button>
      </div>

      <app-error-alert [error]="apiError()" />

      @if (loading()) {
        <div class="dark-card p-5 text-center" style="color: #94a3b8;">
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
                    <p class="small mb-0" style="color: #94a3b8;">{{ role.description }}</p>
                  </div>
                  <button type="button" class="btn btn-dark-ghost btn-sm px-3" (click)="openModal(role)">
                    <i class="bi bi-sliders me-1"></i>Edit
                  </button>
                </div>

                <div class="mt-3 pt-3 border-top" style="border-color: var(--border-subtle) !important;">
                  <div class="small fw-semibold mb-2" style="color: #cbd5e1;">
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

    <!-- Create / Edit Role Modal -->
    @if (modalOpen()) {
      <div class="modal-backdrop fade show"></div>
      <div class="modal fade show d-block" tabindex="-1">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content dark-modal-content shadow-lg">
            <div class="modal-header border-bottom" style="border-color: var(--border-subtle) !important;">
              <h5 class="modal-title fw-bold text-white">{{ editingRole() ? 'Edit Role' : 'Create Role' }}</h5>
              <button type="button" class="btn-close btn-close-white" (click)="modalOpen.set(false)"></button>
            </div>
            <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
              <div class="modal-body d-flex flex-column gap-3">
                <div>
                  <label class="form-label">Role Name *</label>
                  <input type="text" class="form-control" formControlName="name" />
                </div>
                <div>
                  <label class="form-label">Description *</label>
                  <textarea class="form-control" rows="2" formControlName="description"></textarea>
                </div>
                <div>
                  <label class="form-label">Permissions</label>
                  <div class="d-flex flex-column gap-2 p-3 rounded-3" style="background: var(--bg-surface-2); border: 1px solid var(--border-subtle);">
                    @for (perm of allPermissions(); track perm) {
                      <label class="d-flex align-items-center gap-2 small text-light" style="cursor: pointer;">
                        <input
                          type="checkbox"
                          class="form-check-input m-0"
                          [checked]="selectedPermissions().includes(perm)"
                          (change)="togglePermission(perm)"
                        />
                        <span>{{ perm }}</span>
                      </label>
                    }
                  </div>
                </div>
              </div>
              <div class="modal-footer border-top" style="border-color: var(--border-subtle) !important;">
                <button type="button" class="btn btn-dark-ghost" (click)="modalOpen.set(false)">Cancel</button>
                <button type="submit" class="btn btn-primary" [disabled]="saving() || form.invalid">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                  Save Role
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    }
  `
})
export class RoleListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly rolesService = inject(RolesService);
  private readonly toast = inject(ToastService);

  readonly roles = signal<RoleItem[]>([]);
  readonly allPermissions = signal<string[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);
  readonly modalOpen = signal(false);
  readonly editingRole = signal<RoleItem | null>(null);
  readonly selectedPermissions = signal<string[]>([]);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(50)]],
    description: ['', [Validators.required, Validators.maxLength(250)]]
  });

  ngOnInit(): void {
    this.rolesService.getAvailablePermissions().subscribe({ next: (p) => this.allPermissions.set(p) });
    this.loadRoles();
  }

  openModal(role: RoleItem | null): void {
    this.editingRole.set(role);
    this.form.reset({ name: role?.name ?? '', description: role?.description ?? '' });
    this.selectedPermissions.set([...(role?.permissions ?? [])]);
    this.modalOpen.set(true);
  }

  togglePermission(permission: string): void {
    this.selectedPermissions.update((list) =>
      list.includes(permission) ? list.filter((p) => p !== permission) : [...list, permission]
    );
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const payload = { ...this.form.getRawValue(), permissions: this.selectedPermissions() };
    const target = this.editingRole();
    const req$ = target ? this.rolesService.update(target.id, payload) : this.rolesService.create(payload);

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.toast.show(target ? 'Role updated.' : 'Role created.', 'success');
        this.loadRoles();
      },
      error: (err) => {
        this.saving.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }

  private loadRoles(): void {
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
