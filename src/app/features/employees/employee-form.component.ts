import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EmployeeService } from '../../core/services/employee.service';
import { SettingsService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { parseApiError } from '../../core/services/api-error.util';
import { EmployeeStatus, ParsedApiError, SystemSettings } from '../../core/models/api.models';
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
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, ErrorAlertComponent],
  template: `
    <div class="mx-auto" style="max-width: 860px;">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="d-flex align-items-center gap-3">
          <div class="page-icon-tile">
            <i class="bi" [class.bi-pencil-square]="isEditMode()" [class.bi-person-plus-fill]="!isEditMode()"></i>
          </div>
          <div>
            <h1 class="h4 fw-bold text-white mb-0">{{ isEditMode() ? 'Edit Employee' : 'Add New Employee' }}</h1>
            <p class="small mb-0" style="color: #94a3b8;">Validated on both client and server (RFC 7807).</p>
          </div>
        </div>
        <a routerLink="/employees" class="btn btn-dark-ghost btn-sm px-3 py-2">
          <i class="bi bi-arrow-left me-1"></i>Back to Employees
        </a>
      </div>

      <app-error-alert [error]="apiError()" />

      <div class="dark-card p-4">
        @if (loadingEmployee()) {
          <div class="text-center py-5" style="color: #94a3b8;">
            <div class="spinner-border spinner-border-sm text-primary me-2"></div>Loading employee...
          </div>
        } @else {
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="text-uppercase fw-semibold small mb-3" style="color: #818cf8; letter-spacing: 0.06em;">
              Employee Profile
            </div>

            <div class="row g-3">
              <div class="col-md-6">
                <div class="d-flex justify-content-between align-items-center mb-1">
                  <label class="form-label mb-0">
                    Employee Code {{ !isEditMode() && settings()?.autoGenerateEmployeeCode ? '(Auto)' : '*' }}
                  </label>
                  <a routerLink="/settings" class="small text-decoration-none" style="font-size: 0.75rem;">
                    <i class="bi bi-gear me-1"></i>Settings
                  </a>
                </div>
                <input
                  type="text"
                  class="form-control"
                  formControlName="code"
                  [placeholder]="!isEditMode() && settings()?.autoGenerateEmployeeCode ? ('Auto: ' + settings()?.nextEmployeeCodePreview) : 'e.g. EMP-0010'"
                  [class.is-invalid]="isInvalid('code')"
                />
                @if (!isEditMode() && settings()?.autoGenerateEmployeeCode) {
                  <div class="form-text small" style="color: var(--text-secondary);">
                    Leave blank to auto-assign <strong>{{ settings()?.nextEmployeeCodePreview }}</strong>, or type a custom code.
                  </div>
                }
                @if (isInvalid('code')) {
                  <div class="invalid-feedback">Employee code is required (manual mode is active in System Settings).</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label">Full Name *</label>
                <input
                  type="text"
                  class="form-control"
                  formControlName="fullName"
                  placeholder="e.g. Sara Ahmed"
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
                <label class="form-label">Email *</label>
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
                <label class="form-label">Job Title *</label>
                <input
                  type="text"
                  class="form-control"
                  formControlName="jobTitle"
                  placeholder="e.g. Senior Engineer"
                  [class.is-invalid]="isInvalid('jobTitle')"
                />
                @if (isInvalid('jobTitle')) {
                  <div class="invalid-feedback">Job title is required.</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label">Department *</label>
                <input
                  type="text"
                  class="form-control"
                  formControlName="department"
                  placeholder="e.g. Engineering"
                  [class.is-invalid]="isInvalid('department')"
                />
                @if (isInvalid('department')) {
                  <div class="invalid-feedback">Department is required.</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label">Hire Date *</label>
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
                <label class="form-label">Status *</label>
                <select class="form-select" formControlName="status">
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div class="my-4 border-top" style="border-color: var(--border-subtle) !important;"></div>

            <div class="text-uppercase fw-semibold small mb-3" style="color: #34d399; letter-spacing: 0.06em;">
              Compensation &amp; Deductions
            </div>

            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label">Base Monthly Salary *</label>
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
                <label class="form-label">Transport Allowance</label>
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
                <label class="form-label">Housing Allowance</label>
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
                <label class="form-label">Other Deductions</label>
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

            <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top" style="border-color: var(--border-subtle) !important;">
              <a routerLink="/employees" class="btn btn-dark-ghost px-3">Cancel</a>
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
  `
})
export class EmployeeFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly employeeService = inject(EmployeeService);
  private readonly settingsService = inject(SettingsService);
  private readonly toast = inject(ToastService);

  readonly todayIso = new Date().toISOString().slice(0, 10);
  readonly isEditMode = signal(false);
  readonly loadingEmployee = signal(false);
  readonly saving = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);
  readonly settings = signal<SystemSettings | null>(null);

  private employeeId: string | null = null;

  readonly form = this.fb.nonNullable.group({
    code: ['', [Validators.maxLength(30)]],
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
    this.settingsService.get().subscribe({
      next: (s) => {
        this.settings.set(s);
        if (!this.employeeId && !s.autoGenerateEmployeeCode) {
          this.form.controls.code.addValidators([Validators.required]);
          this.form.controls.code.updateValueAndValidity();
        }
      }
    });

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
        this.toast.show(
          this.employeeId ? 'Employee updated successfully.' : 'Employee created successfully.',
          'success'
        );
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
          code: emp.code,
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
