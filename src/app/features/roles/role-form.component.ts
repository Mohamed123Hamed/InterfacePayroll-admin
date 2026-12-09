import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RolesService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { parseApiError } from '../../core/services/api-error.util';
import { ParsedApiError } from '../../core/models/api.models';
import { AuditTimelineComponent } from '../../shared/audit-timeline/audit-timeline.component';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';
import { FieldErrorComponent } from '../../shared/field-error/field-error.component';

@Component({
  selector: 'app-role-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, ErrorAlertComponent, FieldErrorComponent, AuditTimelineComponent],
  template: `
    <div class="mx-auto" style="max-width: 780px;">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="d-flex align-items-center gap-3">
          <div class="page-icon-tile">
            <i class="bi" [class.bi-shield-check]="isEditMode()" [class.bi-shield-plus]="!isEditMode()"></i>
          </div>
          <div>
            <h1 class="h4 fw-bold text-white mb-0">{{ isEditMode() ? 'Edit Role & Permissions' : 'Create New Role' }}</h1>
            <p class="small mb-0" style="color: var(--text-secondary);">Define role details and assign granular permissions.</p>
          </div>
        </div>
        <a routerLink="/roles" class="btn btn-dark-ghost btn-sm px-3 py-2">
          <i class="bi bi-arrow-left me-1"></i>Back to Roles
        </a>
      </div>

      <app-error-alert [error]="apiError()" />

      <div class="dark-card p-4">
        @if (loadingRole()) {
          <div class="text-center py-5" style="color: var(--text-secondary);">
            <div class="spinner-border spinner-border-sm text-primary me-2"></div>Loading role...
          </div>
        } @else {
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="text-uppercase fw-semibold small mb-3" style="color: #818cf8; letter-spacing: 0.06em;">
              Role Details
            </div>

            <div class="row g-3 mb-4">
              <div class="col-md-6">
                <label class="form-label">Role Name *</label>
                <input
                  type="text"
                  class="form-control"
                  formControlName="name"
                  placeholder="e.g. PayrollManager"
                  [class.is-invalid]="isInvalid('name')"
                />
                <app-field-error [control]="form.controls.name" label="Role name" />
              </div>

              <div class="col-12">
                <label class="form-label">Description *</label>
                <textarea
                  class="form-control"
                  rows="2"
                  formControlName="description"
                  placeholder="Describe what users with this role can do..."
                  [class.is-invalid]="isInvalid('description')"
                ></textarea>
                <app-field-error [control]="form.controls.description" label="Description" />
              </div>
            </div>

            <div class="border-top pt-4" style="border-color: var(--border-subtle) !important;">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <div class="text-uppercase fw-semibold small" style="color: #34d399; letter-spacing: 0.06em;">
                  Permissions ({{ selectedPermissions().length }} selected)
                </div>
                <div class="d-flex gap-2">
                  <button type="button" class="btn btn-dark-ghost btn-sm py-1 px-2" (click)="selectAll()">Select All</button>
                  <button type="button" class="btn btn-dark-ghost btn-sm py-1 px-2" (click)="clearAll()">Clear</button>
                </div>
              </div>

              <div class="row g-2">
                @for (perm of allPermissions(); track perm) {
                  <div class="col-md-6">
                    <label
                      class="d-flex align-items-center gap-3 p-3 rounded-3 w-100"
                      style="background: var(--bg-surface-2); border: 1px solid var(--border-subtle); cursor: pointer;"
                    >
                      <input
                        type="checkbox"
                        class="form-check-input m-0"
                        [checked]="selectedPermissions().includes(perm)"
                        (change)="togglePermission(perm)"
                      />
                      <div>
                        <div class="fw-medium text-white small">{{ perm }}</div>
                      </div>
                    </label>
                  </div>
                }
              </div>
            </div>

            <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top" style="border-color: var(--border-subtle) !important;">
              <a routerLink="/roles" class="btn btn-dark-ghost px-3">Cancel</a>
              <button type="submit" class="btn btn-primary px-4" [disabled]="saving()">
                @if (saving()) {
                  <span class="spinner-border spinner-border-sm me-2"></span>Saving...
                } @else {
                  <i class="bi bi-check-lg me-1"></i>{{ isEditMode() ? 'Save Changes' : 'Create Role' }}
                }
              </button>
            </div>
          </form>
        }
      </div>

      @if (roleId()) {
        <div class="mt-4">
          <app-audit-timeline entityName="Role" [entityId]="roleId()" title="Role Audit Log" />
        </div>
      }
    </div>
  `
})
export class RoleFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly rolesService = inject(RolesService);
  private readonly toast = inject(ToastService);

  readonly isEditMode = signal(false);
  readonly loadingRole = signal(false);
  readonly saving = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);
  readonly allPermissions = signal<string[]>([]);
  readonly selectedPermissions = signal<string[]>([]);
  readonly roleId = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(50)]],
    description: ['', [Validators.required, Validators.maxLength(250)]]
  });

  ngOnInit(): void {
    this.rolesService.getAvailablePermissions().subscribe({ next: (p) => this.allPermissions.set(p) });

    const id = this.route.snapshot.paramMap.get('id');
    this.roleId.set(id);
    if (id) {
      this.isEditMode.set(true);
      this.loadRole(id);
    }
  }

  isInvalid(controlName: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[controlName];
    return c.invalid && (c.touched || c.dirty);
  }

  togglePermission(permission: string): void {
    this.selectedPermissions.update((list) =>
      list.includes(permission) ? list.filter((p) => p !== permission) : [...list, permission]
    );
  }

  selectAll(): void {
    this.selectedPermissions.set([...this.allPermissions()]);
  }

  clearAll(): void {
    this.selectedPermissions.set([]);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.apiError.set(null);

    const payload = { ...this.form.getRawValue(), permissions: this.selectedPermissions() };
    const id = this.roleId();
    const req$ = id ? this.rolesService.update(id, payload) : this.rolesService.create(payload);

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.show(id ? 'Role updated successfully.' : 'Role created successfully.', 'success');
        this.router.navigate(['/roles']);
      },
      error: (err) => {
        this.saving.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }

  private loadRole(id: string): void {
    this.loadingRole.set(true);
    this.rolesService.getAll().subscribe({
      next: (roles) => {
        const found = roles.find((r) => r.id === id);
        if (found) {
          this.form.patchValue({ name: found.name, description: found.description });
          this.selectedPermissions.set([...found.permissions]);
        }
        this.loadingRole.set(false);
      },
      error: (err) => {
        this.loadingRole.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }
}
