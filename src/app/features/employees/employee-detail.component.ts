import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EmployeeService } from '../../core/services/employee.service';
import { parseApiError } from '../../core/services/api-error.util';
import { Employee, ParsedApiError } from '../../core/models/api.models';
import { AuditTimelineComponent } from '../../shared/audit-timeline/audit-timeline.component';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';

@Component({
  selector: 'app-employee-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, DatePipe, RouterLink, ErrorAlertComponent, AuditTimelineComponent],
  template: `
    <div class="mx-auto" style="max-width: 1040px;">
      <!-- Header -->
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="d-flex align-items-center gap-3">
          <div class="page-icon-tile">
            <i class="bi bi-person-vcard-fill"></i>
          </div>
          <div>
            <div class="d-flex align-items-center gap-2">
              <h1 class="h4 fw-bold text-white mb-0">
                {{ employee()?.fullName || 'Employee Details' }}
              </h1>
              @if (employee()?.code; as code) {
                <span class="badge bg-dark border border-secondary text-info">{{ code }}</span>
              }
            </div>
            <p class="small mb-0" style="color: var(--text-secondary);">
              Full profile, compensation structure, and complete audit trail.
            </p>
          </div>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2">
          @if (employee(); as emp) {
            <a [routerLink]="['/employees', emp.id, 'payslip']" class="btn btn-emerald-soft btn-sm px-3 py-2">
              <i class="bi bi-receipt me-1"></i>View Payslip
            </a>
            <a [routerLink]="['/employees', emp.id, 'edit']" class="btn btn-primary btn-sm px-3 py-2">
              <i class="bi bi-pencil-square me-1"></i>Edit Employee
            </a>
          }
          <a routerLink="/employees" class="btn btn-dark-ghost btn-sm px-3 py-2">
            <i class="bi bi-arrow-left me-1"></i>Back
          </a>
        </div>
      </div>

      <app-error-alert [error]="apiError()" />

      @if (loading()) {
        <div class="dark-card p-5 text-center" style="color: var(--text-secondary);">
          <div class="spinner-border spinner-border-sm text-primary me-2"></div>
          Loading employee details...
        </div>
      } @else if (employee(); as emp) {
        <!-- Profile & Compensation Section -->
        <div class="row g-4 mb-4">
          <!-- Profile Info -->
          <div class="col-lg-6">
            <div class="dark-card p-4 h-100">
              <div class="d-flex align-items-center justify-content-between mb-4">
                <div class="text-uppercase fw-semibold small" style="color: #818cf8; letter-spacing: 0.06em;">
                  Profile Information
                </div>
                <span
                  class="status-pill"
                  [class.pill-active]="emp.status === 'Active'"
                  [class.pill-inactive]="emp.status === 'Inactive'"
                >
                  <i class="bi" [class.bi-check-circle-fill]="emp.status === 'Active'" [class.bi-pause-circle-fill]="emp.status === 'Inactive'"></i>
                  {{ emp.status }}
                </span>
              </div>

              <div class="d-flex flex-column gap-3">
                <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                  <span class="small" style="color: var(--text-secondary);">Employee Code</span>
                  <span class="fw-semibold text-white">{{ emp.code }}</span>
                </div>
                <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                  <span class="small" style="color: var(--text-secondary);">Full Name</span>
                  <span class="fw-semibold text-white">{{ emp.fullName }}</span>
                </div>
                <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                  <span class="small" style="color: var(--text-secondary);">Email</span>
                  <span class="text-light">{{ emp.email }}</span>
                </div>
                <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                  <span class="small" style="color: var(--text-secondary);">Job Title</span>
                  <span class="text-light">{{ emp.jobTitle }}</span>
                </div>
                <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                  <span class="small" style="color: var(--text-secondary);">Department</span>
                  <span class="status-pill pill-dept py-0 px-2">{{ emp.department }}</span>
                </div>
                <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                  <span class="small" style="color: var(--text-secondary);">Hire Date</span>
                  <span class="text-light">{{ emp.hireDate | date: 'mediumDate' }}</span>
                </div>
                <div class="d-flex justify-content-between">
                  <span class="small" style="color: var(--text-secondary);">Created At</span>
                  <span class="small text-light">{{ emp.createdAtUtc | date: 'medium' }}</span>
                </div>
                @if (emp.updatedAtUtc) {
                  <div class="d-flex justify-content-between">
                    <span class="small" style="color: var(--text-secondary);">Last Updated</span>
                    <span class="small text-light">{{ emp.updatedAtUtc | date: 'medium' }}</span>
                  </div>
                }
              </div>
            </div>
          </div>

          <!-- Compensation Info -->
          <div class="col-lg-6">
            <div class="dark-card p-4 h-100">
              <div class="text-uppercase fw-semibold small mb-4" style="color: #34d399; letter-spacing: 0.06em;">
                Monthly Compensation Structure
              </div>

              <div class="d-flex flex-column gap-3">
                <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                  <span class="small" style="color: var(--text-secondary);">Base Monthly Salary</span>
                  <span class="fw-semibold text-white">{{ emp.baseMonthlySalary | currency: 'USD':'symbol':'1.2-2' }}</span>
                </div>
                <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                  <span class="small" style="color: var(--text-secondary);">Transport Allowance</span>
                  <span class="text-light">{{ emp.transportAllowance | currency: 'USD':'symbol':'1.2-2' }}</span>
                </div>
                <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                  <span class="small" style="color: var(--text-secondary);">Housing Allowance</span>
                  <span class="text-light">{{ emp.housingAllowance | currency: 'USD':'symbol':'1.2-2' }}</span>
                </div>
                <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                  <span class="small" style="color: var(--text-secondary);">Other Deductions</span>
                  <span style="color: #f87171;">-{{ emp.otherDeductions | currency: 'USD':'symbol':'1.2-2' }}</span>
                </div>
                <div class="p-3 rounded-3 mt-2 d-flex justify-content-between align-items-center" style="background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.28);">
                  <span class="fw-semibold" style="color: #10b981;">Estimated Monthly Gross</span>
                  <span class="h5 fw-bold mb-0" style="color: #10b981;">
                    {{ (emp.baseMonthlySalary + emp.transportAllowance + emp.housingAllowance) | currency: 'USD':'symbol':'1.2-2' }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Audit Log Section Directly Underneath Details -->
        <app-audit-timeline entityName="Employee" [entityId]="emp.id" title="Employee Audit Log" anchorId="audit-log" />
      }
    </div>
  `
})
export class EmployeeDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly employeeService = inject(EmployeeService);

  readonly employee = signal<Employee | null>(null);
  readonly loading = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);

  private scrollToAudit = false;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.scrollToAudit = this.route.snapshot.queryParamMap.get('tab') === 'audit';

    if (id) {
      this.loadDetails(id);
    }
  }

  private loadDetails(id: string): void {
    this.loading.set(true);
    this.apiError.set(null);

    this.employeeService.getById(id).subscribe({
      next: (emp) => {
        this.employee.set(emp);
        this.loading.set(false);
        if (this.scrollToAudit) {
          setTimeout(() => {
            document.getElementById('audit-log')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 120);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }
}
