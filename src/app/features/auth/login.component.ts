import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { parseApiError } from '../../core/services/api-error.util';
import { ParsedApiError } from '../../core/models/api.models';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, ErrorAlertComponent],
  template: `
    <div class="login-wrapper d-flex align-items-center justify-content-center min-vh-100 py-5 px-3">
      <div class="card border-0 shadow-lg login-card w-100">
        <div class="card-body p-4 p-md-5">
          <div class="text-center mb-4">
            <div class="login-icon mx-auto mb-3">
              <i class="bi bi-building-check fs-3"></i>
            </div>
            <h1 class="h4 fw-bold mb-1">Interface Payroll</h1>
            <p class="text-muted small mb-0">Employee Management &amp; Payroll Dashboard</p>
          </div>

          <app-error-alert [error]="apiError()" />

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="mb-3">
              <label for="email" class="form-label fw-medium">Email address</label>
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
              <label for="password" class="form-label fw-medium">Password</label>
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

          <hr class="my-4" />

          <div class="small text-muted mb-2 fw-medium">Demo accounts (click to fill):</div>
          <div class="d-grid gap-2">
            <button
              type="button"
              class="btn btn-outline-secondary btn-sm text-start d-flex justify-content-between align-items-center"
              (click)="fillDemo('hr@interface.com', 'Hr@123456')"
            >
              <span><strong>HR Admin:</strong> hr&#64;interface.com</span>
              <span class="badge bg-primary">Full Access</span>
            </button>
            <button
              type="button"
              class="btn btn-outline-secondary btn-sm text-start d-flex justify-content-between align-items-center"
              (click)="fillDemo('sara.ahmed@interface.com', 'Emp@123456')"
            >
              <span><strong>Employee:</strong> sara.ahmed&#64;interface.com</span>
              <span class="badge bg-info text-dark">Own Payslip</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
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
