import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { parseApiError } from '../../core/services/api-error.util';
import { ParsedApiError } from '../../core/models/api.models';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';

@Component({
  selector: 'app-login',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ErrorAlertComponent],
  template: `
    <div class="login-canvas d-flex align-items-center justify-content-center py-5 px-3 position-relative">
      <button
        type="button"
        class="btn btn-dark-ghost btn-sm position-absolute top-0 end-0 m-3 d-inline-flex align-items-center gap-2 px-3"
        (click)="theme.toggle()"
      >
        <i class="bi" [class.bi-sun-fill]="theme.isDark()" [class.text-warning]="theme.isDark()" [class.bi-moon-stars-fill]="!theme.isDark()" [class.text-primary]="!theme.isDark()"></i>
        <span class="small">{{ theme.isDark() ? 'Light Mode' : 'Dark Mode' }}</span>
      </button>

      <div class="login-card shadow-lg w-100 p-4 p-md-5">
        <div class="text-center mb-4">
          <div class="brand-logo-mark mx-auto mb-3" style="width: 52px; height: 52px; font-size: 1.5rem;">
            <i class="bi bi-layers-fill"></i>
          </div>
          <h1 class="h4 fw-bold text-white mb-1">Interface Payroll</h1>
          <p class="small mb-0" style="color: #94a3b8;">Sign in to manage employees and payroll</p>
        </div>

        <app-error-alert [error]="apiError()" />

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="mb-3">
            <label for="email" class="form-label">Email Address</label>
            <input
              id="email"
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

          <div class="mb-4">
            <label for="password" class="form-label">Password</label>
            <input
              id="password"
              type="password"
              class="form-control"
              formControlName="password"
              placeholder="Enter your password"
              [class.is-invalid]="isInvalid('password')"
            />
            @if (isInvalid('password')) {
              <div class="invalid-feedback">Password is required.</div>
            }
          </div>

          <button type="submit" class="btn btn-primary w-100 py-2 fw-semibold" [disabled]="loading()">
            @if (loading()) {
              <span class="spinner-border spinner-border-sm me-2"></span>Signing in...
            } @else {
              <i class="bi bi-box-arrow-in-right me-2"></i>Sign In
            }
          </button>
        </form>

        <div class="my-4 border-top" style="border-color: var(--border-subtle) !important;"></div>

        <div class="small mb-2 fw-medium" style="color: #94a3b8;">Quick demo access:</div>
        <div class="d-grid gap-2">
          <button
            type="button"
            class="btn btn-dark-ghost btn-sm text-start d-flex justify-content-between align-items-center gap-2 py-2 px-3"
            (click)="fillDemo('hr@interface.com', 'Hr@123456')"
          >
            <span class="text-truncate"><strong class="text-white">HR Admin:</strong>&nbsp;<span style="color: var(--text-secondary);">hr&#64;interface.com</span></span>
            <span class="status-pill pill-dept py-0 px-2 flex-shrink-0" style="font-size: 0.72rem;">Full Access</span>
          </button>
          <button
            type="button"
            class="btn btn-dark-ghost btn-sm text-start d-flex justify-content-between align-items-center gap-2 py-2 px-3"
            (click)="fillDemo('sara.ahmed@interface.com', 'Emp@123456')"
          >
            <span class="text-truncate"><strong class="text-white">Employee:</strong>&nbsp;<span style="color: var(--text-secondary);">sara.ahmed&#64;interface.com</span></span>
            <span class="status-pill pill-active py-0 px-2 flex-shrink-0" style="font-size: 0.72rem;">Own Payslip</span>
          </button>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  readonly theme = inject(ThemeService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  fillDemo(email: string, password: string): void {
    this.form.patchValue({ email, password });
    this.apiError.set(null);
  }

  isInvalid(controlName: 'email' | 'password'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.apiError.set(null);

    this.authService.login(this.form.getRawValue()).subscribe({
      next: (session) => {
        this.loading.set(false);
        if (session.role === 'HR') {
          this.router.navigate(['/employees']);
        } else if (session.employeeId) {
          this.router.navigate(['/employees', session.employeeId, 'payslip']);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }
}
