import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EmployeeService } from '../../core/services/employee.service';
import { parseApiError } from '../../core/services/api-error.util';
import { AuditLog, Employee, ParsedApiError } from '../../core/models/api.models';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';

@Component({
  selector: 'app-employee-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, DatePipe, RouterLink, ErrorAlertComponent],
  template: `
    <div class="mx-auto" style="max-width: 1020px;">
      <!-- Header -->
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="d-flex align-items-center gap-3">
          <div class="page-icon-tile">
            <i class="bi bi-person-vcard-fill"></i>
          </div>
          <div>
            <h1 class="h4 fw-bold text-white mb-0">
              {{ employee()?.fullName || 'Employee Details' }}
            </h1>
            <p class="small mb-0" style="color: #94a3b8;">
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
        <div class="dark-card p-5 text-center" style="color: #94a3b8;">
          <div class="spinner-border spinner-border-sm text-primary me-2"></div>
          Loading employee details...
        </div>
      } @else if (employee(); as emp) {
        <!-- Tab Switcher -->
        <div class="d-flex align-items-center gap-2 mb-4">
          <button
            type="button"
            class="btn btn-sm px-3 py-2 d-inline-flex align-items-center gap-2"
            [class.btn-primary]="activeTab() === 'details'"
            [class.btn-dark-ghost]="activeTab() !== 'details'"
            (click)="activeTab.set('details')"
          >
            <i class="bi bi-person-lines-fill"></i>
            <span>Overview &amp; Compensation</span>
          </button>

          <button
            type="button"
            class="btn btn-sm px-3 py-2 d-inline-flex align-items-center gap-2"
            [class.btn-primary]="activeTab() === 'audit'"
            [class.btn-dark-ghost]="activeTab() !== 'audit'"
            (click)="activeTab.set('audit')"
          >
            <i class="bi bi-clock-history"></i>
            <span>Audit Log</span>
            <span class="badge rounded-pill bg-dark border border-secondary">{{ auditLogs().length }}</span>
          </button>
        </div>

        @if (activeTab() === 'details') {
          <div class="row g-4">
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
                    <span class="small" style="color: #94a3b8;">Full Name</span>
                    <span class="fw-semibold text-white">{{ emp.fullName }}</span>
                  </div>
                  <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                    <span class="small" style="color: #94a3b8;">Email</span>
                    <span class="text-light">{{ emp.email }}</span>
                  </div>
                  <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                    <span class="small" style="color: #94a3b8;">Job Title</span>
                    <span class="text-light">{{ emp.jobTitle }}</span>
                  </div>
                  <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                    <span class="small" style="color: #94a3b8;">Department</span>
                    <span class="status-pill pill-dept py-0 px-2">{{ emp.department }}</span>
                  </div>
                  <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                    <span class="small" style="color: #94a3b8;">Hire Date</span>
                    <span class="text-light">{{ emp.hireDate | date: 'mediumDate' }}</span>
                  </div>
                  <div class="d-flex justify-content-between">
                    <span class="small" style="color: #94a3b8;">Created At</span>
                    <span class="small text-light">{{ emp.createdAtUtc | date: 'medium' }}</span>
                  </div>
                  @if (emp.updatedAtUtc) {
                    <div class="d-flex justify-content-between">
                      <span class="small" style="color: #94a3b8;">Last Updated</span>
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
                    <span class="small" style="color: #94a3b8;">Base Monthly Salary</span>
                    <span class="fw-semibold text-white">{{ emp.baseMonthlySalary | currency: 'USD':'symbol':'1.2-2' }}</span>
                  </div>
                  <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                    <span class="small" style="color: #94a3b8;">Transport Allowance</span>
                    <span class="text-light">{{ emp.transportAllowance | currency: 'USD':'symbol':'1.2-2' }}</span>
                  </div>
                  <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                    <span class="small" style="color: #94a3b8;">Housing Allowance</span>
                    <span class="text-light">{{ emp.housingAllowance | currency: 'USD':'symbol':'1.2-2' }}</span>
                  </div>
                  <div class="d-flex justify-content-between border-bottom pb-2" style="border-color: var(--border-subtle) !important;">
                    <span class="small" style="color: #94a3b8;">Other Deductions</span>
                    <span style="color: #f87171;">-{{ emp.otherDeductions | currency: 'USD':'symbol':'1.2-2' }}</span>
                  </div>
                  <div class="p-3 rounded-3 mt-2 d-flex justify-content-between align-items-center" style="background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.28);">
                    <span class="fw-semibold" style="color: #6ee7b7;">Estimated Monthly Gross</span>
                    <span class="h5 fw-bold mb-0" style="color: #34d399;">
                      {{ (emp.baseMonthlySalary + emp.transportAllowance + emp.housingAllowance) | currency: 'USD':'symbol':'1.2-2' }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        } @else {
          <!-- Audit Log Tab -->
          <div class="dark-card overflow-hidden">
            <div class="p-3 px-4 border-bottom d-flex justify-content-between align-items-center" style="border-color: var(--border-subtle) !important;">
              <div class="fw-semibold text-white d-flex align-items-center gap-2">
                <i class="bi bi-clock-history text-primary"></i>
                <span>Employee Audit Trail</span>
              </div>
              <span class="small" style="color: #94a3b8;">Newest events first</span>
            </div>

            @if (auditLogs().length === 0) {
              <div class="p-5 text-center" style="color: #94a3b8;">
                <i class="bi bi-journal-text fs-2 d-block mb-2 opacity-50"></i>
                No audit log entries recorded for this employee yet.
              </div>
            } @else {
              <div class="table-responsive">
                <table class="table lumina-table">
                  <thead>
                    <tr>
                      <th>Action</th>
                      <th>Performed By</th>
                      <th>Changes / Details</th>
                      <th class="text-end">Timestamp (UTC)</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (log of auditLogs(); track log.id) {
                      <tr>
                        <td>
                          <span
                            class="status-pill"
                            [class.pill-active]="log.action === 'Created'"
                            [class.pill-dept]="log.action === 'Updated'"
                            [class.pill-inactive]="log.action === 'Deleted'"
                          >
                            <i
                              class="bi"
                              [class.bi-plus-circle-fill]="log.action === 'Created'"
                              [class.bi-pencil-fill]="log.action === 'Updated'"
                              [class.bi-trash3-fill]="log.action === 'Deleted'"
                            ></i>
                            {{ log.action }}
                          </span>
                        </td>
                        <td class="text-light fw-medium">{{ log.performedBy }}</td>
                        <td class="small" style="color: #cbd5e1; max-width: 440px;">{{ log.details }}</td>
                        <td class="text-end small" style="color: #94a3b8; white-space: nowrap;">
                          {{ log.timestampUtc | date: 'medium' }}
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        }
      }
    </div>
  `
})
export class EmployeeDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly employeeService = inject(EmployeeService);

  readonly employee = signal<Employee | null>(null);
  readonly auditLogs = signal<AuditLog[]>([]);
  readonly loading = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);
  readonly activeTab = signal<'details' | 'audit'>('details');

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    const tab = this.route.snapshot.queryParamMap.get('tab');
    if (tab === 'audit') {
      this.activeTab.set('audit');
    }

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
        this.loadAuditLogs(id);
      },
      error: (err) => {
        this.loading.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }

  private loadAuditLogs(id: string): void {
    this.employeeService.getAuditLogs(id).subscribe({
      next: (logs) => this.auditLogs.set(logs),
      error: () => {
        // Non-blocking
      }
    });
  }
}
