import { Component, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EmployeeService } from '../../core/services/employee.service';
import { parseApiError } from '../../core/services/api-error.util';
import { EmployeeStatus, ParsedApiError } from '../../core/models/api.models';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';

function notFutureDateValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value as string;
  if (!value) {
    return null;
  }
  const today = new Date().toISOString().slice(0, 10);
  return value > today ? { futureDate: true } : null;
}

@Component({
  selector: 'app-employee-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ErrorAlertComponent],
  template: `
    <div class="container py-4">
      <div class="row justify-content-center">
        <div class="col-lg-8">
          <div class="d-flex justify-content-between align-items-center mb-4">
            <div>
              <h1 class="h3 fw-bold mb-1">{{ isEditMode() ? 'Edit Employee' : 'Add New Employee' }}</h1>
              <p class="text-muted small mb-0">All fields are validated on both client and server.</p>
            </div>
            <a routerLink="/employees" class="btn btn-outline-secondary btn-sm">
              <i class="bi bi-arrow-left me-1"></i>Back to List
            </a>
          </div>

          <app-error-alert [error]="apiError()" />

          <div class="card border-0 shadow-sm">
            <div class="card-body p-4">
              @if (loadingEmployee()) {
                <div class="text-center py-5 text-muted">
                  <div class="spinner-border spinner-border-sm me-2"></div>Loading employee...
                </div>
              } @else {
                <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
                  <div class="row g-3">
                    <div class="col-md-6">
                      <label class="form-label fw-medium">Full Name *</label>
                      <input
                        type="text"
                        class="form-control"
                        formControlName="fullName"
                        [class.is-invalid]="isInvalid('fullName')"
                      />
                      @if (isInvalid('fullName')) {
                        <div class="invalid-feedback">
                          @if (form.controls.fullName.errors?.['required']) { Full name is required. }
                          @else if (form.controls.fullName.errors?.['maxlength']) { Maximum 100 characters allowed. }
                        </div>
                      }
                    </div>

                    <div class="col-md-6">
                      <label class="form-label fw-medium">Email *</label>
                      <input
                        type="email"
                        class="form-control"
                        formControlName="email"
                        [class.is-invalid]="isInvalid('email')"
                      />
                      @if (isInvalid('email')) {
                        <div class="invalid-feedback">Please enter a valid email address.</div>
                      }
                    </div>

                    <div class="col-md-6">
                      <label class="form-label fw-medium">Job Title *</label>
                      <input
                        type="text"
                        class="form-control"
                        formControlName="jobTitle"
                        [class.is-invalid]="isInvalid('jobTitle')"
                      />
                      @if (isInvalid('jobTitle')) {
                        <div class="invalid-feedback">Job title is required.</div>
                      }
                    </div>

                    <div class="col-md-6">
                      <label class="form-label fw-medium">Department *</label>
                      <input
                        type="text"
                        class="form-control"
                        formControlName="department"
                        [class.is-invalid]="isInvalid('department')"
                      />
                      @if (isInvalid('department')) {
                        <div class="invalid-feedback">Department is required.</div>
                      }
                    </div>

                    <div class="col-md-6">
                      <label class="form-label fw-medium">Hire Date *</label>
                      <input
                        type="date"
                        class="form-control"
                        formControlName="hireDate"
                        [max]="todayIso"
                        [class.is-invalid]="isInvalid('hireDate')"
                      />
                      @if (isInvalid('hireDate')) {
                        <div class="invalid-feedback">
                          @if (form.controls.hireDate.errors?.['required']) { Hire date is required. }
                          @else if (form.controls.hireDate.errors?.['futureDate']) { Hire date cannot be in the future. }
                        </div>
                      }
                    </div>

                    <div class="col-md-6">
                      <label class="form-label fw-medium">Status *</label>
                      <select class="form-select" formControlName="status">
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>

                    <div class="col-12"><hr class="my-2" /><h6 class="text-muted mb-0">Compensation &amp; Deductions</h6></div>

                    <div class="col-md-6">
                      <label class="form-label fw-medium">Base Monthly Salary *</label>
                      <div class="input-group">
                        <span class="input-group-text">$</span>
                        <input
                          type="number"
                          step="0.01"
                          class="form-control"
                          formControlName="baseMonthlySalary"
                          [class.is-invalid]="isInvalid('baseMonthlySalary')"
                        />
                        @if (isInvalid('baseMonthlySalary')) {
                          <div class="invalid-feedback">Base monthly salary must be greater than 0.</div>
                        }
                      </div>
                    </div>

                    <div class="col-md-6">
                      <label class="form-label fw-medium">Transport Allowance</label>
                      <div class="input-group">
                        <span class="input-group-text">$</span>
                        <input
                          type="number"
                          step="0.01"
                          class="form-control"
                          formControlName="transportAllowance"
                          [class.is-invalid]="isInvalid('transportAllowance')"
                        />
                        @if (isInvalid('transportAllowance')) {
                          <div class="invalid-feedback">Cannot be negative.</div>
                        }
                      </div>
                    </div>

                    <div class="col-md-6">
                      <label class="form-label fw-medium">Housing Allowance</label>
                      <div class="input-group">
                        <span class="input-group-text">$</span>
                        <input
                          type="number"
                          step="0.01"
                          class="form-control"
                          formControlName="housingAllowance"
                          [class.is-invalid]="isInvalid('housingAllowance')"
                        />
                        @if (isInvalid('housingAllowance')) {
                          <div class="invalid-feedback">Cannot be negative.</div>
                        }
                      </div>
                    </div>

                    <div class="col-md-6">
                      <label class="form-label fw-medium">Other Deductions</label>
                      <div class="input-group">
                        <span class="input-group-text">$</span>
                        <input
                          type="number"
                          step="0.01"
                          class="form-control"
                          formControlName="otherDeductions"
                          [class.is-invalid]="isInvalid('otherDeductions')"
                        />
                        @if (isInvalid('otherDeductions')) {
                          <div class="invalid-feedback">Cannot be negative.</div>
                        }
                      </div>
                    </div>
                  </div>

                  <div class="d-flex justify-content-end gap-2 mt-4">
                    <a routerLink="/employees" class="btn btn-outline-secondary">Cancel</a>
                    <button type="submit" class="btn btn-primary px-4" [disabled]="saving()">
                      @if (saving()) {
                        <span class="spinner-border spinner-border-sm me-2"></span>Saving...
                      } @else {
                        <i class="bi bi-check-lg me-1"></i>{{ isEditMode() ? 'Save Changes' : 'Create Employee' }}
                      }
                    </button>
                  </div>
                </form>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class EmployeeFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly employeeService = inject(EmployeeService);

  readonly todayIso = new Date().toISOString().slice(0, 10);
  readonly isEditMode = signal(false);
  readonly loadingEmployee = signal(false);
  readonly saving = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);

  private employeeId: string | null = null;

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    jobTitle: ['', [Validators.required]],
    department: ['', [Validators.required]],
    hireDate: [this.todayIso, [Validators.required, notFutureDateValidator]],
    status: ['Active' as EmployeeStatus, [Validators.required]],
    baseMonthlySalary: [0, [Validators.required, Validators.min(0.01)]],
    transportAllowance: [0, [Validators.required, Validators.min(0)]],
    housingAllowance: [0, [Validators.required, Validators.min(0)]],
    otherDeductions: [0, [Validators.required, Validators.min(0)]]
  });

  ngOnInit(): void {
    this.employeeId = this.route.snapshot.paramMap.get('id');
    if (this.employeeId) {
      this.isEditMode.set(true);
      this.loadEmployee(this.employeeId);
    }
  }

  isInvalid(controlName: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.apiError.set(null);

    const payload = this.form.getRawValue();
    const request$ = this.employeeId
      ? this.employeeService.update(this.employeeId, payload)
      : this.employeeService.create(payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/employees']);
      },
      error: (err) => {
        this.saving.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }

  private loadEmployee(id: string): void {
    this.loadingEmployee.set(true);
    this.employeeService.getById(id).subscribe({
      next: (emp) => {
        this.form.patchValue({
          fullName: emp.fullName,
          email: emp.email,
          jobTitle: emp.jobTitle,
          department: emp.department,
          hireDate: emp.hireDate,
          status: emp.status,
          baseMonthlySalary: emp.baseMonthlySalary,
          transportAllowance: emp.transportAllowance,
          housingAllowance: emp.housingAllowance,
          otherDeductions: emp.otherDeductions
        });
        this.loadingEmployee.set(false);
      },
      error: (err) => {
        this.loadingEmployee.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }
}
