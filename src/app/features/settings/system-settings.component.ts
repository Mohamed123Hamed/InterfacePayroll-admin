import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SettingsService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { parseApiError } from '../../core/services/api-error.util';
import { ParsedApiError } from '../../core/models/api.models';
import { AuditTimelineComponent } from '../../shared/audit-timeline/audit-timeline.component';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';

@Component({
  selector: 'app-system-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ErrorAlertComponent, AuditTimelineComponent],
  template: `
    <div class="mx-auto" style="max-width: 860px;">
      <div class="d-flex align-items-center gap-3 mb-4">
        <div class="page-icon-tile"><i class="bi bi-gear-fill"></i></div>
        <div>
          <h1 class="h4 fw-bold text-white mb-0">System Settings</h1>
          <p class="small mb-0" style="color: var(--text-secondary);">
            Configure organization defaults and automatic vs. manual employee code numbering.
          </p>
        </div>
      </div>

      <app-error-alert [error]="apiError()" />

      <div class="dark-card p-4">
        @if (loading()) {
          <div class="text-center py-5" style="color: var(--text-secondary);">
            <div class="spinner-border spinner-border-sm text-primary me-2"></div>Loading settings...
          </div>
        } @else {
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <!-- General Settings -->
            <div class="text-uppercase fw-semibold small mb-3" style="color: #818cf8; letter-spacing: 0.06em;">
              Organization Defaults
            </div>
            <div class="row g-3 mb-4">
              <div class="col-md-8">
                <label class="form-label">Company Name *</label>
                <input
                  type="text"
                  class="form-control"
                  formControlName="companyName"
                  [class.is-invalid]="isInvalid('companyName')"
                />
                @if (isInvalid('companyName')) {
                  <div class="invalid-feedback">Company name is required (max 100 characters).</div>
                }
              </div>
              <div class="col-md-4">
                <label class="form-label">Default Currency *</label>
                <select class="form-select" formControlName="defaultCurrency">
                  <option value="USD">USD ($)</option>
                  <option value="EGP">EGP (E£)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="SAR">SAR (﷼)</option>
                </select>
              </div>
            </div>

            <div class="border-top my-4" style="border-color: var(--border-subtle) !important;"></div>

            <!-- Code Generation Settings -->
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div class="text-uppercase fw-semibold small" style="color: #34d399; letter-spacing: 0.06em;">
                Employee Code Numbering
              </div>
              <div class="status-pill pill-dept">
                <i class="bi bi-upc-scan"></i>
                <span>Next Preview: <strong>{{ livePreview() }}</strong></span>
              </div>
            </div>

            <div class="p-3 rounded-3 mb-4 d-flex flex-wrap justify-content-between align-items-center gap-3" style="background: var(--bg-surface-2); border: 1px solid var(--border-subtle);">
              <div>
                <div class="fw-semibold text-white">Auto-Generate Employee Codes</div>
                <div class="small" style="color: var(--text-secondary);">
                  @if (form.controls.autoGenerateEmployeeCode.value) {
                    Enabled — New employees automatically receive the next sequential code (e.g. {{ livePreview() }}).
                  } @else {
                    Disabled (Manual Mode) — HR must enter a unique code manually when creating an employee.
                  }
                </div>
              </div>
              <div class="form-check form-switch m-0">
                <input
                  type="checkbox"
                  class="form-check-input"
                  style="width: 3rem; height: 1.5rem; cursor: pointer;"
                  formControlName="autoGenerateEmployeeCode"
                />
              </div>
            </div>

            <div class="row g-3">
              <div class="col-md-4">
                <label class="form-label">Code Prefix *</label>
                <input
                  type="text"
                  class="form-control"
                  formControlName="employeeCodePrefix"
                  placeholder="EMP-"
                  [class.is-invalid]="isInvalid('employeeCodePrefix')"
                />
                @if (isInvalid('employeeCodePrefix')) {
                  <div class="invalid-feedback">Prefix is required (max 15 chars).</div>
                }
              </div>
              <div class="col-md-4">
                <label class="form-label">Next Sequence Number *</label>
                <input
                  type="number"
                  min="1"
                  class="form-control"
                  formControlName="employeeCodeNextNumber"
                  [class.is-invalid]="isInvalid('employeeCodeNextNumber')"
                />
                @if (isInvalid('employeeCodeNextNumber')) {
                  <div class="invalid-feedback">Must be at least 1.</div>
                }
              </div>
              <div class="col-md-4">
                <label class="form-label">Zero Padding (digits) *</label>
                <input
                  type="number"
                  min="1"
                  max="8"
                  class="form-control"
                  formControlName="employeeCodePadding"
                  [class.is-invalid]="isInvalid('employeeCodePadding')"
                />
                @if (isInvalid('employeeCodePadding')) {
                  <div class="invalid-feedback">Must be between 1 and 8.</div>
                }
              </div>
            </div>

            <div class="d-flex justify-content-end mt-4 pt-3 border-top" style="border-color: var(--border-subtle) !important;">
              <button type="submit" class="btn btn-primary px-4" [disabled]="saving() || form.invalid">
                @if (saving()) {
                  <span class="spinner-border spinner-border-sm me-2"></span>Saving...
                } @else {
                  <i class="bi bi-check-lg me-1"></i>Save Settings
                }
              </button>
            </div>
          </form>
        }
      </div>

      @if (settingsId()) {
        <div class="mt-4">
          <app-audit-timeline
            entityName="SystemSetting"
            [entityId]="settingsId()"
            [refreshKey]="auditRefreshKey()"
            title="System Settings Audit Log"
          />
        </div>
      }
    </div>
  `
})
export class SystemSettingsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly settingsService = inject(SettingsService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);
  readonly settingsId = signal<string | null>(null);
  readonly auditRefreshKey = signal(0);

  readonly form = this.fb.nonNullable.group({
    companyName: ['Interface', [Validators.required, Validators.maxLength(100)]],
    defaultCurrency: ['USD', [Validators.required]],
    autoGenerateEmployeeCode: [true],
    employeeCodePrefix: ['EMP-', [Validators.required, Validators.maxLength(15)]],
    employeeCodeNextNumber: [1, [Validators.required, Validators.min(1)]],
    employeeCodePadding: [4, [Validators.required, Validators.min(1), Validators.max(8)]]
  });

  ngOnInit(): void {
    this.loading.set(true);
    this.settingsService.get().subscribe({
      next: (s) => {
        this.settingsId.set(s.id);
        this.form.patchValue({
          companyName: s.companyName,
          defaultCurrency: s.defaultCurrency,
          autoGenerateEmployeeCode: s.autoGenerateEmployeeCode,
          employeeCodePrefix: s.employeeCodePrefix,
          employeeCodeNextNumber: s.employeeCodeNextNumber,
          employeeCodePadding: s.employeeCodePadding
        });
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }

  livePreview(): string {
    const v = this.form.getRawValue();
    const prefix = (v.employeeCodePrefix || 'EMP-').trim().toUpperCase();
    const num = Math.max(1, Number(v.employeeCodeNextNumber) || 1);
    const pad = Math.min(8, Math.max(1, Number(v.employeeCodePadding) || 4));
    return `${prefix}${String(num).padStart(pad, '0')}`;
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

    this.settingsService.update(this.form.getRawValue()).subscribe({
      next: (updated) => {
        this.settingsId.set(updated.id);
        this.auditRefreshKey.update((k) => k + 1);
        this.saving.set(false);
        this.toast.show('System settings saved successfully.', 'success');
      },
      error: (err) => {
        this.saving.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }
}
