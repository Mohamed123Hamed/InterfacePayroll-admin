import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RolesService, UsersService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { parseApiError } from '../../core/services/api-error.util';
import { ParsedApiError, RoleItem } from '../../core/models/api.models';
import { AuditTimelineComponent } from '../../shared/audit-timeline/audit-timeline.component';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';
import { FieldErrorComponent } from '../../shared/field-error/field-error.component';

@Component({
  selector: 'app-user-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, ErrorAlertComponent, FieldErrorComponent, AuditTimelineComponent],
  template: `
    <div class="mx-auto" style="max-width: 780px;">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="d-flex align-items-center gap-3">
          <div class="page-icon-tile">
            <i class="bi" [class.bi-person-gear]="isEditMode()" [class.bi-person-plus-fill]="!isEditMode()"></i>
          </div>
          <div>
            <h1 class="h4 fw-bold text-white mb-0">{{ isEditMode() ? 'Edit User & Role' : 'Add System User' }}</h1>
            <p class="small mb-0" style="color: var(--text-secondary);">
              {{ isEditMode() ? 'Update account details, reset password, or change assigned role.' : 'Create a new account and assign its role.' }}
            </p>
          </div>
        </div>
        <a routerLink="/users" class="btn btn-dark-ghost btn-sm px-3 py-2">
          <i class="bi bi-arrow-left me-1"></i>Back to Users
        </a>
      </div>

      <app-error-alert [error]="apiError()" />

      <div class="dark-card p-4">
        @if (loadingUser()) {
          <div class="text-center py-5" style="color: var(--text-secondary);">
            <div class="spinner-border spinner-border-sm text-primary me-2"></div>Loading user...
          </div>
        } @else {
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="text-uppercase fw-semibold small mb-3" style="color: #818cf8; letter-spacing: 0.06em;">
              Account Information
            </div>

            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label">Full Name *</label>
                <input
                  type="text"
                  class="form-control"
                  formControlName="fullName"
                  placeholder="e.g. Nadia Samir"
                  [class.is-invalid]="isInvalid('fullName')"
                />
                <app-field-error [control]="form.controls.fullName" label="Full name" />
              </div>

              <div class="col-md-6">
                <label class="form-label">Email Address *</label>
                <input
                  type="email"
                  class="form-control"
                  formControlName="email"
                  placeholder="name@interface.com"
                  [class.is-invalid]="isInvalid('email')"
                />
                <app-field-error [control]="form.controls.email" label="Email" />
              </div>

              <div class="col-md-6">
                <label class="form-label">
                  {{ isEditMode() ? 'New Password (optional)' : 'Password * (min 6 characters)' }}
                </label>
                <input
                  type="password"
                  class="form-control"
                  formControlName="password"
                  [placeholder]="isEditMode() ? 'Leave blank to keep current password' : 'Enter a strong password'"
                  [class.is-invalid]="isInvalid('password')"
                />
                <app-field-error [control]="form.controls.password" label="Password" />
              </div>

              <div class="col-md-6">
                <label class="form-label">Assigned Role *</label>
                <select class="form-select" formControlName="role">
                  <option value="Unassigned">Unassigned (No Role)</option>
                  @for (r of roles(); track r.id) {
                    <option [value]="r.name">{{ r.name }}</option>
                  }
                </select>
              </div>
            </div>

            <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top" style="border-color: var(--border-subtle) !important;">
              <a routerLink="/users" class="btn btn-dark-ghost px-3">Cancel</a>
              <button type="submit" class="btn btn-primary px-4" [disabled]="saving()">
                @if (saving()) {
                  <span class="spinner-border spinner-border-sm me-2"></span>Saving...
                } @else {
                  <i class="bi bi-check-lg me-1"></i>{{ isEditMode() ? 'Save Changes' : 'Create User' }}
                }
              </button>
            </div>
          </form>
        }
      </div>

      @if (userId()) {
        <div class="mt-4">
          <app-audit-timeline entityName="User" [entityId]="userId()" title="User Audit Log" />
        </div>
      }
    </div>
  `
})
export class UserFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly usersService = inject(UsersService);
  private readonly rolesService = inject(RolesService);
  private readonly toast = inject(ToastService);

  readonly isEditMode = signal(false);
  readonly loadingUser = signal(false);
  readonly roles = signal<RoleItem[]>([]);
  readonly saving = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);
  readonly userId = signal<string | null>(null);

  private linkedEmployeeId: string | null = null;

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: ['HR', [Validators.required]]
  });

  ngOnInit(): void {
    this.rolesService.getAll().subscribe({ next: (r) => this.roles.set(r) });
    const id = this.route.snapshot.paramMap.get('id');
    this.userId.set(id);

    if (id) {
      this.isEditMode.set(true);
      this.form.controls.password.clearValidators();
      this.form.controls.password.addValidators([Validators.minLength(6)]);
      this.form.controls.password.updateValueAndValidity();
      this.loadUser(id);
    }
  }

  isInvalid(controlName: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[controlName];
    return c.invalid && (c.touched || c.dirty);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.apiError.set(null);

    const v = this.form.getRawValue();
    const id = this.userId();
    const req$ = id
      ? this.usersService.update(id, {
          fullName: v.fullName,
          email: v.email,
          role: v.role,
          newPassword: v.password.trim() || null,
          employeeId: this.linkedEmployeeId
        })
      : this.usersService.create({
          fullName: v.fullName,
          email: v.email,
          password: v.password,
          role: v.role
        });

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.show(id ? 'User updated successfully.' : 'User created successfully.', 'success');
        this.router.navigate(['/users']);
      },
      error: (err) => {
        this.saving.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }

  private loadUser(id: string): void {
    this.loadingUser.set(true);
    this.usersService.getById(id).subscribe({
      next: (u) => {
        this.linkedEmployeeId = u.employeeId ?? null;
        this.form.patchValue({
          fullName: u.fullName,
          email: u.email,
          role: u.role,
          password: ''
        });
        this.loadingUser.set(false);
      },
      error: (err) => {
        this.loadingUser.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }
}
