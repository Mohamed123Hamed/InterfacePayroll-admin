import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { RolesService, UsersService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { parseApiError } from '../../core/services/api-error.util';
import { ParsedApiError, RoleItem } from '../../core/models/api.models';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';

@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ErrorAlertComponent],
  template: `
    <div class="mx-auto" style="max-width: 780px;">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="d-flex align-items-center gap-3">
          <div class="page-icon-tile"><i class="bi bi-person-plus-fill"></i></div>
          <div>
            <h1 class="h4 fw-bold text-white mb-0">Add System User</h1>
            <p class="small mb-0" style="color: var(--text-secondary);">Create a new account and assign its role.</p>
          </div>
        </div>
        <a routerLink="/users" class="btn btn-dark-ghost btn-sm px-3 py-2">
          <i class="bi bi-arrow-left me-1"></i>Back to Users
        </a>
      </div>

      <app-error-alert [error]="apiError()" />

      <div class="dark-card p-4">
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
              @if (isInvalid('fullName')) {
                <div class="invalid-feedback">Full name is required (max 100 chars).</div>
              }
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
              @if (isInvalid('email')) {
                <div class="invalid-feedback">Please enter a valid email address.</div>
              }
            </div>

            <div class="col-md-6">
              <label class="form-label">Password * (min 6 characters)</label>
              <input
                type="password"
                class="form-control"
                formControlName="password"
                placeholder="Enter a strong password"
                [class.is-invalid]="isInvalid('password')"
              />
              @if (isInvalid('password')) {
                <div class="invalid-feedback">Password must be at least 6 characters.</div>
              }
            </div>

            <div class="col-md-6">
              <label class="form-label">Role *</label>
              <select class="form-select" formControlName="role">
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
                <span class="spinner-border spinner-border-sm me-2"></span>Creating...
              } @else {
                <i class="bi bi-check-lg me-1"></i>Create User
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class UserFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly usersService = inject(UsersService);
  private readonly rolesService = inject(RolesService);
  private readonly toast = inject(ToastService);

  readonly roles = signal<RoleItem[]>([]);
  readonly saving = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: ['HR', [Validators.required]]
  });

  ngOnInit(): void {
    this.rolesService.getAll().subscribe({ next: (r) => this.roles.set(r) });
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

    this.usersService.create(this.form.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.show('User created successfully.', 'success');
        this.router.navigate(['/users']);
      },
      error: (err) => {
        this.saving.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }
}
