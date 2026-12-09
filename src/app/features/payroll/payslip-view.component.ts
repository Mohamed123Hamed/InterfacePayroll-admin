import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, PercentPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { EmployeeService } from '../../core/services/employee.service';
import { parseApiError } from '../../core/services/api-error.util';
import { ParsedApiError, Payslip } from '../../core/models/api.models';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';

@Component({
  selector: 'app-payslip-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, PercentPipe, FormsModule, RouterLink, ErrorAlertComponent],
  template: `
    <div class="mx-auto" style="max-width: 980px;">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 no-print">
        <div class="d-flex align-items-center gap-3">
          <div class="page-icon-tile">
            <i class="bi bi-receipt-cutoff"></i>
          </div>
          <div>
            <h1 class="h4 fw-bold text-white mb-0">Monthly Payslip</h1>
            <p class="small mb-0" style="color: #94a3b8;">Progressive income tax &amp; social insurance breakdown</p>
          </div>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2">
          <input
            type="month"
            class="form-control form-control-sm"
            style="width: 175px"
            [(ngModel)]="selectedMonth"
            (change)="loadPayslip()"
          />
          <button
            type="button"
            class="btn btn-emerald-soft btn-sm px-3 py-2"
            (click)="printPayslip()"
            [disabled]="!payslip()"
          >
            <i class="bi bi-printer me-1"></i>Print
          </button>
          @if (auth.isHr()) {
            <a routerLink="/employees" class="btn btn-dark-ghost btn-sm px-3 py-2">
              <i class="bi bi-arrow-left me-1"></i>Employees
            </a>
          }
        </div>
      </div>

      <app-error-alert [error]="apiError()" />

      @if (loading()) {
        <div class="dark-card p-5 text-center" style="color: #94a3b8;">
          <div class="spinner-border spinner-border-sm text-primary me-2"></div>Calculating payslip...
        </div>
      } @else if (payslip(); as slip) {
        <div class="dark-card overflow-hidden">
          <!-- Payslip Banner -->
          <div class="p-4 border-bottom" style="background: linear-gradient(135deg, rgba(99, 102, 241, 0.16), rgba(37, 99, 235, 0.08)); border-color: var(--border-subtle) !important;">
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <div class="text-uppercase small fw-semibold" style="color: #a5b4fc; letter-spacing: 0.06em;">
                  Employee Payslip
                </div>
                <h2 class="h4 fw-bold text-white mb-1">{{ slip.employeeName }}</h2>
                <div class="small" style="color: #cbd5e1;">
                  {{ slip.jobTitle }} &middot;
                  <span class="status-pill pill-dept py-0 px-2 ms-1">{{ slip.department }}</span>
                </div>
              </div>
              <div class="text-md-end">
                <div class="small" style="color: #94a3b8;">Pay Period</div>
                <div class="h4 fw-bold text-white mb-0">{{ slip.month }}</div>
              </div>
            </div>
          </div>

          <div class="p-4">
            <!-- KPI Cards -->
            <div class="row g-3 mb-4">
              <div class="col-md-4">
                <div class="p-3 rounded-3" style="background-color: var(--bg-surface-2); border: 1px solid var(--border-subtle);">
                  <div class="small" style="color: #94a3b8;">Gross Salary</div>
                  <div class="h4 fw-bold text-white mb-0 mt-1">{{ slip.grossSalary | currency: 'USD':'symbol':'1.2-2' }}</div>
                </div>
              </div>
              <div class="col-md-4">
                <div class="p-3 rounded-3" style="background-color: rgba(239, 68, 68, 0.08); border: 1px solid rgba(239, 68, 68, 0.25);">
                  <div class="small" style="color: #fca5a5;">Total Deductions</div>
                  <div class="h4 fw-bold mb-0 mt-1" style="color: #f87171;">-{{ slip.totalDeductions | currency: 'USD':'symbol':'1.2-2' }}</div>
                </div>
              </div>
              <div class="col-md-4">
                <div class="p-3 rounded-3" style="background-color: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3);">
                  <div class="small fw-medium" style="color: #6ee7b7;">Net Pay</div>
                  <div class="h4 fw-bold mb-0 mt-1" style="color: #34d399;">{{ slip.netSalary | currency: 'USD':'symbol':'1.2-2' }}</div>
                </div>
              </div>
            </div>

            <div class="row g-4">
              <!-- Earnings -->
              <div class="col-md-6">
                <h6 class="fw-bold text-uppercase small mb-3" style="color: #94a3b8; letter-spacing: 0.05em;">Earnings</h6>
                <table class="table lumina-table table-sm">
                  <tbody>
                    <tr>
                      <td>Base Monthly Salary</td>
                      <td class="text-end fw-medium text-white">{{ slip.baseSalary | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                    <tr>
                      <td>Transport Allowance</td>
                      <td class="text-end">{{ slip.transportAllowance | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                    <tr>
                      <td>Housing Allowance</td>
                      <td class="text-end">{{ slip.housingAllowance | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                    <tr class="fw-bold" style="background-color: var(--bg-surface-2);">
                      <td class="text-white">Gross Salary</td>
                      <td class="text-end text-white">{{ slip.grossSalary | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <!-- Deductions -->
              <div class="col-md-6">
                <h6 class="fw-bold text-uppercase small mb-3" style="color: #94a3b8; letter-spacing: 0.05em;">Deductions</h6>
                <table class="table lumina-table table-sm">
                  <tbody>
                    <tr>
                      <td>Progressive Income Tax</td>
                      <td class="text-end" style="color: #f87171;">{{ slip.incomeTax | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                    <tr>
                      <td>
                        Social Insurance ({{ slip.socialInsuranceRate | percent: '1.0-2' }} of base)
                        @if (slip.socialInsuranceCap !== null) {
                          <span class="status-pill pill-dept py-0 px-2 ms-1" style="font-size: 0.7rem;">
                            Cap {{ slip.socialInsuranceCap | currency: 'USD':'symbol':'1.0-0' }}
                          </span>
                        }
                      </td>
                      <td class="text-end" style="color: #f87171;">{{ slip.socialInsurance | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                    <tr>
                      <td>Other Deductions</td>
                      <td class="text-end" style="color: #f87171;">{{ slip.otherDeductions | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                    <tr class="fw-bold" style="background-color: var(--bg-surface-2);">
                      <td class="text-white">Total Deductions</td>
                      <td class="text-end" style="color: #f87171;">{{ slip.totalDeductions | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- Progressive Tax Brackets -->
            <div class="mt-4 pt-4 border-top" style="border-color: var(--border-subtle) !important;">
              <h6 class="fw-bold text-uppercase small mb-3" style="color: #94a3b8; letter-spacing: 0.05em;">
                Progressive Tax Brackets Applied
              </h6>
              <div class="table-responsive rounded-3 border" style="border-color: var(--border-subtle) !important;">
                <table class="table lumina-table table-sm">
                  <thead>
                    <tr>
                      <th>Bracket Range</th>
                      <th class="text-end">Rate</th>
                      <th class="text-end">Taxable Amount</th>
                      <th class="text-end">Tax</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (b of slip.taxBreakdown; track b.minAmount) {
                      <tr>
                        <td>
                          {{ b.minAmount | currency: 'USD':'symbol':'1.0-0' }}
                          &ndash;
                          @if (b.maxAmount !== null) {
                            {{ b.maxAmount | currency: 'USD':'symbol':'1.0-0' }}
                          } @else {
                            Above
                          }
                        </td>
                        <td class="text-end">{{ b.rate | percent: '1.0-2' }}</td>
                        <td class="text-end">{{ b.taxableAmount | currency: 'USD':'symbol':'1.2-2' }}</td>
                        <td class="text-end fw-semibold text-white">{{ b.taxAmount | currency: 'USD':'symbol':'1.2-2' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>

            <div class="mt-4 small" style="color: #94a3b8;">
              <i class="bi bi-info-circle me-1 text-primary"></i>
              <strong class="text-light">Rounding Rule:</strong> {{ slip.roundingRule }}
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class PayslipViewComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly employeeService = inject(EmployeeService);
  readonly auth = inject(AuthService);

  readonly payslip = signal<Payslip | null>(null);
  readonly loading = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);

  selectedMonth = new Date().toISOString().slice(0, 7);
  private employeeId = '';

  ngOnInit(): void {
    this.employeeId = this.route.snapshot.paramMap.get('id') ?? '';
    if (this.employeeId) {
      this.loadPayslip();
    }
  }

  loadPayslip(): void {
    if (!this.employeeId) {
      return;
    }

    this.loading.set(true);
    this.apiError.set(null);
    this.payslip.set(null);

    this.employeeService.getPayslip(this.employeeId, this.selectedMonth).subscribe({
      next: (slip) => {
        this.payslip.set(slip);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }

  printPayslip(): void {
    window.print();
  }
}
