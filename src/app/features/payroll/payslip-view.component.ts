import { Component, OnInit, inject, signal } from '@angular/core';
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
  imports: [CurrencyPipe, PercentPipe, FormsModule, RouterLink, ErrorAlertComponent],
  template: `
    <div class="container py-4">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 no-print">
        <div>
          <h1 class="h3 fw-bold mb-1">Monthly Payslip</h1>
          <p class="text-muted small mb-0">Progressive tax &amp; social insurance breakdown</p>
        </div>

        <div class="d-flex align-items-center gap-2">
          <input
            type="month"
            class="form-control form-control-sm"
            style="width: 170px"
            [(ngModel)]="selectedMonth"
            (change)="loadPayslip()"
          />
          <button type="button" class="btn btn-outline-primary btn-sm" (click)="printPayslip()" [disabled]="!payslip()">
            <i class="bi bi-printer me-1"></i>Print
          </button>
          @if (auth.isHr()) {
            <a routerLink="/employees" class="btn btn-outline-secondary btn-sm">
              <i class="bi bi-arrow-left me-1"></i>Employees
            </a>
          }
        </div>
      </div>

      <app-error-alert [error]="apiError()" />

      @if (loading()) {
        <div class="card border-0 shadow-sm">
          <div class="card-body text-center py-5 text-muted">
            <div class="spinner-border spinner-border-sm me-2"></div>Calculating payslip...
          </div>
        </div>
      } @else if (payslip(); as slip) {
        <div class="card border-0 shadow-sm payslip-sheet">
          <div class="card-header bg-navy text-white p-4">
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <div class="small text-white-50 text-uppercase">Employee Payslip</div>
                <h2 class="h4 fw-bold mb-0">{{ slip.employeeName }}</h2>
                <div class="small text-white-50">{{ slip.jobTitle }} &middot; {{ slip.department }}</div>
              </div>
              <div class="text-md-end">
                <div class="small text-white-50">Pay Period</div>
                <div class="h5 fw-bold mb-0">{{ slip.month }}</div>
              </div>
            </div>
          </div>

          <div class="card-body p-4">
            <!-- KPI Row -->
            <div class="row g-3 mb-4">
              <div class="col-md-4">
                <div class="p-3 rounded-3 bg-light border">
                  <div class="small text-muted">Gross Salary</div>
                  <div class="h4 fw-bold mb-0">{{ slip.grossSalary | currency: 'USD':'symbol':'1.2-2' }}</div>
                </div>
              </div>
              <div class="col-md-4">
                <div class="p-3 rounded-3 bg-light border">
                  <div class="small text-muted">Total Deductions</div>
                  <div class="h4 fw-bold text-danger mb-0">-{{ slip.totalDeductions | currency: 'USD':'symbol':'1.2-2' }}</div>
                </div>
              </div>
              <div class="col-md-4">
                <div class="p-3 rounded-3 bg-success-subtle border border-success-subtle">
                  <div class="small text-success-emphasis fw-medium">Net Pay</div>
                  <div class="h4 fw-bold text-success mb-0">{{ slip.netSalary | currency: 'USD':'symbol':'1.2-2' }}</div>
                </div>
              </div>
            </div>

            <div class="row g-4">
              <!-- Earnings -->
              <div class="col-md-6">
                <h6 class="fw-bold text-uppercase text-muted small mb-3">Earnings</h6>
                <table class="table table-sm mb-0">
                  <tbody>
                    <tr>
                      <td>Base Monthly Salary</td>
                      <td class="text-end fw-medium">{{ slip.baseSalary | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                    <tr>
                      <td>Transport Allowance</td>
                      <td class="text-end">{{ slip.transportAllowance | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                    <tr>
                      <td>Housing Allowance</td>
                      <td class="text-end">{{ slip.housingAllowance | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                    <tr class="table-light fw-bold">
                      <td>Gross Salary</td>
                      <td class="text-end">{{ slip.grossSalary | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <!-- Deductions -->
              <div class="col-md-6">
                <h6 class="fw-bold text-uppercase text-muted small mb-3">Deductions</h6>
                <table class="table table-sm mb-0">
                  <tbody>
                    <tr>
                      <td>Progressive Income Tax</td>
                      <td class="text-end text-danger">{{ slip.incomeTax | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                    <tr>
                      <td>
                        Social Insurance ({{ slip.socialInsuranceRate | percent: '1.0-2' }} of base)
                        @if (slip.socialInsuranceCap !== null) {
                          <span class="badge bg-light text-dark border ms-1">
                            Cap: {{ slip.socialInsuranceCap | currency: 'USD':'symbol':'1.0-0' }}
                          </span>
                        }
                      </td>
                      <td class="text-end text-danger">{{ slip.socialInsurance | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                    <tr>
                      <td>Other Deductions</td>
                      <td class="text-end text-danger">{{ slip.otherDeductions | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                    <tr class="table-light fw-bold">
                      <td>Total Deductions</td>
                      <td class="text-end text-danger">{{ slip.totalDeductions | currency: 'USD':'symbol':'1.2-2' }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- Progressive Tax Breakdown -->
            <div class="mt-4 pt-3 border-top">
              <h6 class="fw-bold text-uppercase text-muted small mb-3">Progressive Tax Brackets Applied</h6>
              <div class="table-responsive">
                <table class="table table-sm table-bordered align-middle mb-0">
                  <thead class="table-light">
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
                        <td class="text-end fw-medium">{{ b.taxAmount | currency: 'USD':'symbol':'1.2-2' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>

            <div class="mt-4 small text-muted">
              <i class="bi bi-info-circle me-1"></i>
              <strong>Rounding Rule:</strong> {{ slip.roundingRule }}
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
