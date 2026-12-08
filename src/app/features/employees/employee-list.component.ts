import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EmployeeService } from '../../core/services/employee.service';
import { ToastService } from '../../core/services/toast.service';
import { parseApiError } from '../../core/services/api-error.util';
import { Employee, EmployeeStatus, EmployeeSummary, PagedResult, ParsedApiError } from '../../core/models/api.models';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';

type SortField = 'fullName' | 'hireDate' | 'baseMonthlySalary';

@Component({
  selector: 'app-employee-list',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink, ErrorAlertComponent],
  template: `
    <div>
      <!-- Page Header (Lumina Style) -->
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="d-flex align-items-center gap-3">
          <div class="page-icon-tile">
            <i class="bi bi-people-fill"></i>
          </div>
          <div>
            <h1 class="h4 fw-bold text-white mb-0">Employees</h1>
            <p class="small mb-0" style="color: #94a3b8;">
              Manage employee profiles, compensation, and monthly payroll payslips.
            </p>
          </div>
        </div>

        <div class="d-flex align-items-center gap-2">
          <button
            type="button"
            class="btn btn-emerald-soft d-inline-flex align-items-center gap-2 px-3 py-2"
            [disabled]="!pagedResult()?.items?.length"
            (click)="exportCsv()"
          >
            <i class="bi bi-file-earmark-spreadsheet"></i>
            <span>Export CSV</span>
          </button>
          <a routerLink="/employees/new" class="btn btn-primary d-inline-flex align-items-center gap-2 px-3 py-2">
            <i class="bi bi-plus-lg"></i>
            <span>Add Employee</span>
          </a>
        </div>
      </div>

      <!-- Executive KPI Summary Cards -->
      @if (summary(); as stats) {
        <div class="row g-3 mb-4">
          <div class="col-6 col-xl-3">
            <div class="dark-card p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <div class="small" style="color: #94a3b8;">Total Employees</div>
                <div class="h4 fw-bold text-white mb-0 mt-1">{{ stats.totalEmployees }}</div>
                <div style="font-size: 0.74rem; color: #64748b;">{{ stats.departmentCount }} departments</div>
              </div>
              <div class="page-icon-tile" style="color: #60a5fa;">
                <i class="bi bi-people"></i>
              </div>
            </div>
          </div>

          <div class="col-6 col-xl-3">
            <div class="dark-card p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <div class="small" style="color: #94a3b8;">Active Workforce</div>
                <div class="h4 fw-bold mb-0 mt-1" style="color: #34d399;">{{ stats.activeEmployees }}</div>
                <div style="font-size: 0.74rem; color: #fbbf24;">{{ stats.inactiveEmployees }} inactive</div>
              </div>
              <div class="page-icon-tile" style="color: #34d399;">
                <i class="bi bi-person-check"></i>
              </div>
            </div>
          </div>

          <div class="col-6 col-xl-3">
            <div class="dark-card p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <div class="small" style="color: #94a3b8;">Active Base Payroll</div>
                <div class="h4 fw-bold text-white mb-0 mt-1">
                  {{ stats.totalMonthlyBasePayroll | currency: 'USD':'symbol':'1.0-0' }}
                </div>
                <div style="font-size: 0.74rem; color: #64748b;">per month (base)</div>
              </div>
              <div class="page-icon-tile" style="color: #c084fc;">
                <i class="bi bi-cash-stack"></i>
              </div>
            </div>
          </div>

          <div class="col-6 col-xl-3">
            <div class="dark-card p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <div class="small" style="color: #94a3b8;">Avg Base Salary</div>
                <div class="h4 fw-bold text-white mb-0 mt-1">
                  {{ stats.averageBaseSalary | currency: 'USD':'symbol':'1.0-0' }}
                </div>
                <div style="font-size: 0.74rem; color: #64748b;">active employees</div>
              </div>
              <div class="page-icon-tile" style="color: #38bdf8;">
                <i class="bi bi-graph-up-arrow"></i>
              </div>
            </div>
          </div>
        </div>
      }

      <app-error-alert [error]="apiError()" />

      <!-- Search & Collapsible Filters Bar -->
      <div class="dark-card p-3 mb-4">
        <div class="d-flex flex-wrap align-items-center gap-2">
          <div class="input-group flex-grow-1" style="min-width: 240px;">
            <input
              type="text"
              class="form-control"
              placeholder="Search by name, email, or job title..."
              [(ngModel)]="search"
              (keyup.enter)="applyFilters()"
            />
            <button type="button" class="btn btn-primary px-3" title="Search" (click)="applyFilters()">
              <i class="bi bi-search"></i>
            </button>
          </div>

          <button
            type="button"
            class="btn btn-dark-ghost d-inline-flex align-items-center gap-2 px-3 py-2"
            (click)="showFilters.set(!showFilters())"
          >
            <i class="bi bi-sliders2"></i>
            <span>Filters</span>
            @if (activeFilterCount() > 0) {
              <span class="badge rounded-pill bg-primary">{{ activeFilterCount() }}</span>
            }
            <i class="bi" [class.bi-chevron-down]="!showFilters()" [class.bi-chevron-up]="showFilters()"></i>
          </button>
        </div>

        @if (showFilters()) {
          <div class="row g-3 mt-2 pt-3 border-top" style="border-color: var(--border-subtle) !important;">
            <div class="col-md-4">
              <label class="form-label small">Department</label>
              <select class="form-select" [(ngModel)]="department" (change)="applyFilters()">
                <option value="">All Departments</option>
                @for (dept of departments(); track dept) {
                  <option [value]="dept">{{ dept }}</option>
                }
              </select>
            </div>

            <div class="col-md-4">
              <label class="form-label small">Status</label>
              <select class="form-select" [(ngModel)]="status" (change)="applyFilters()">
                <option value="">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div class="col-md-4 d-flex align-items-end gap-2">
              <button type="button" class="btn btn-primary flex-grow-1" (click)="applyFilters()">
                Apply Filters
              </button>
              <button type="button" class="btn btn-dark-ghost px-3" title="Reset Filters" (click)="resetFilters()">
                <i class="bi bi-arrow-counterclockwise me-1"></i>Reset
              </button>
            </div>
          </div>
        }
      </div>

      <!-- Data Table Card -->
      <div class="dark-card">
        <div class="table-responsive" style="overflow: visible;">
          <table class="table lumina-table table-hover">
            <thead>
              <tr>
                <th style="cursor: pointer;" (click)="toggleSort('fullName')">
                  Employee <i class="bi ms-1" [class]="sortIcon('fullName')"></i>
                </th>
                <th>Job Title</th>
                <th>Department</th>
                <th style="cursor: pointer;" (click)="toggleSort('hireDate')">
                  Hire Date <i class="bi ms-1" [class]="sortIcon('hireDate')"></i>
                </th>
                <th class="text-end" style="cursor: pointer;" (click)="toggleSort('baseMonthlySalary')">
                  Base Salary <i class="bi ms-1" [class]="sortIcon('baseMonthlySalary')"></i>
                </th>
                <th class="text-center">Status</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @if (loading()) {
                <tr>
                  <td colspan="7" class="text-center py-5" style="color: #94a3b8;">
                    <div class="spinner-border spinner-border-sm text-primary me-2"></div>
                    Loading employees...
                  </td>
                </tr>
              } @else if (sortedItems().length === 0) {
                <tr>
                  <td colspan="7" class="text-center py-5" style="color: #94a3b8;">
                    <i class="bi bi-inbox fs-2 d-block mb-2 opacity-50"></i>
                    No employees found matching your filters.
                  </td>
                </tr>
              } @else {
                @for (emp of sortedItems(); track emp.id) {
                  <tr>
                    <td>
                      <div class="d-flex align-items-center gap-3">
                        <div class="avatar-circle">{{ getInitials(emp.fullName) }}</div>
                        <div>
                          <div class="d-flex align-items-center gap-2">
                            <span class="fw-semibold text-white">{{ emp.fullName }}</span>
                            @if (emp.code) {
                              <span class="badge bg-dark border border-secondary text-info" style="font-size: 0.68rem;">{{ emp.code }}</span>
                            }
                          </div>
                          <div class="small" style="color: #94a3b8;">{{ emp.email }}</div>
                        </div>
                      </div>
                    </td>
                    <td class="text-light">{{ emp.jobTitle }}</td>
                    <td>
                      <span class="status-pill pill-dept">{{ emp.department }}</span>
                    </td>
                    <td style="color: #cbd5e1;">{{ emp.hireDate | date: 'mediumDate' }}</td>
                    <td class="text-end fw-semibold text-white">
                      {{ emp.baseMonthlySalary | currency: 'USD':'symbol':'1.2-2' }}
                    </td>
                    <td class="text-center">
                      <span
                        class="status-pill"
                        [class.pill-active]="emp.status === 'Active'"
                        [class.pill-inactive]="emp.status === 'Inactive'"
                      >
                        <i class="bi" [class.bi-check-circle-fill]="emp.status === 'Active'" [class.bi-pause-circle-fill]="emp.status === 'Inactive'"></i>
                        {{ emp.status }}
                      </span>
                    </td>
                    <td class="text-end">
                      <div class="action-dropdown-wrapper" (click)="$event.stopPropagation()">
                        <button
                          type="button"
                          class="btn-row-action"
                          [class.open]="openActionRowId() === emp.id"
                          (click)="toggleActionMenu(emp.id)"
                        >
                          <span>Actions</span>
                          <i class="bi" [class.bi-chevron-down]="openActionRowId() !== emp.id" [class.bi-chevron-up]="openActionRowId() === emp.id"></i>
                        </button>

                        @if (openActionRowId() === emp.id) {
                          <div class="action-dropdown-menu">
                            <a
                              [routerLink]="['/employees', emp.id]"
                              class="action-menu-item"
                              (click)="openActionRowId.set(null)"
                            >
                              <i class="bi bi-person-vcard text-light"></i>
                              <span>Details</span>
                            </a>
                            <a
                              [routerLink]="['/employees', emp.id]"
                              [queryParams]="{ tab: 'audit' }"
                              class="action-menu-item"
                              (click)="openActionRowId.set(null)"
                            >
                              <i class="bi bi-clock-history text-warning"></i>
                              <span>Audit Log</span>
                            </a>
                            <a
                              [routerLink]="['/employees', emp.id, 'payslip']"
                              class="action-menu-item"
                              (click)="openActionRowId.set(null)"
                            >
                              <i class="bi bi-receipt text-info"></i>
                              <span>View Payslip</span>
                            </a>
                            <a
                              [routerLink]="['/employees', emp.id, 'edit']"
                              class="action-menu-item"
                              (click)="openActionRowId.set(null)"
                            >
                              <i class="bi bi-pencil-square text-primary"></i>
                              <span>Edit Employee</span>
                            </a>
                            <div class="action-menu-divider"></div>
                            <button
                              type="button"
                              class="action-menu-item danger"
                              (click)="confirmDelete(emp)"
                            >
                              <i class="bi bi-trash3"></i>
                              <span>Delete</span>
                            </button>
                          </div>
                        }
                      </div>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>

        <!-- Pagination & Page Size Footer (Lumina Style) -->
        @if (pagedResult(); as result) {
          <div class="p-3 border-top d-flex flex-wrap justify-content-between align-items-center gap-3" style="border-color: var(--border-subtle) !important;">
            <div class="d-flex align-items-center gap-2">
              <button
                type="button"
                class="page-circle-btn"
                title="First Page"
                [disabled]="!result.hasPreviousPage || loading()"
                (click)="goToPage(1)"
              >
                <i class="bi bi-chevron-double-left"></i>
              </button>
              <button
                type="button"
                class="page-circle-btn"
                title="Previous Page"
                [disabled]="!result.hasPreviousPage || loading()"
                (click)="goToPage(result.page - 1)"
              >
                <i class="bi bi-chevron-left"></i>
              </button>

              @for (p of pageNumbers(result.totalPages); track p) {
                <button
                  type="button"
                  class="page-circle-btn"
                  [class.active]="p === result.page"
                  [disabled]="loading()"
                  (click)="goToPage(p)"
                >
                  {{ p }}
                </button>
              }

              <button
                type="button"
                class="page-circle-btn"
                title="Next Page"
                [disabled]="!result.hasNextPage || loading()"
                (click)="goToPage(result.page + 1)"
              >
                <i class="bi bi-chevron-right"></i>
              </button>
              <button
                type="button"
                class="page-circle-btn"
                title="Last Page"
                [disabled]="!result.hasNextPage || loading()"
                (click)="goToPage(result.totalPages)"
              >
                <i class="bi bi-chevron-double-right"></i>
              </button>

              <span class="small ms-2 d-none d-sm-inline" style="color: #94a3b8;">
                Showing <strong class="text-white">{{ result.items.length }}</strong> of
                <strong class="text-white">{{ result.totalCount }}</strong>
              </span>
            </div>

            <!-- Page Size Selector Dropdown -->
            <div class="action-dropdown-wrapper" (click)="$event.stopPropagation()">
              <button
                type="button"
                class="btn btn-primary btn-sm px-3 py-2 d-inline-flex align-items-center gap-2"
                (click)="pageSizeMenuOpen.set(!pageSizeMenuOpen())"
              >
                <span>Page Size: {{ pageSize }}</span>
                <i class="bi bi-chevron-down" style="font-size: 0.72rem;"></i>
              </button>

              @if (pageSizeMenuOpen()) {
                <div class="action-dropdown-menu" style="min-width: 130px; bottom: calc(100% + 6px); top: auto;">
                  @for (size of [5, 10, 25]; track size) {
                    <button
                      type="button"
                      class="action-menu-item justify-content-between"
                      (click)="changePageSize(size)"
                    >
                      <span>{{ size }} rows</span>
                      @if (pageSize === size) {
                        <i class="bi bi-check2 text-primary"></i>
                      }
                    </button>
                  }
                </div>
              }
            </div>
          </div>
        }
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    @if (employeeToDelete(); as target) {
      <div class="modal-backdrop fade show"></div>
      <div class="modal fade show d-block" tabindex="-1" role="dialog">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content dark-modal-content shadow-lg">
            <div class="modal-header border-bottom" style="border-color: var(--border-subtle) !important;">
              <h5 class="modal-title fw-bold text-white">
                <i class="bi bi-exclamation-triangle-fill text-danger me-2"></i>Delete Employee
              </h5>
              <button type="button" class="btn-close btn-close-white" (click)="employeeToDelete.set(null)"></button>
            </div>
            <div class="modal-body" style="color: #cbd5e1;">
              Are you sure you want to permanently delete
              <strong class="text-white">{{ target.fullName }}</strong>
              (<span style="color: #94a3b8;">{{ target.email }}</span>)?
            </div>
            <div class="modal-footer border-top" style="border-color: var(--border-subtle) !important;">
              <button type="button" class="btn btn-dark-ghost" (click)="employeeToDelete.set(null)">Cancel</button>
              <button type="button" class="btn btn-danger" [disabled]="deleting()" (click)="executeDelete()">
                @if (deleting()) {
                  <span class="spinner-border spinner-border-sm me-1"></span>Deleting...
                } @else {
                  <i class="bi bi-trash3 me-1"></i>Delete
                }
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `
})
export class EmployeeListComponent implements OnInit {
  private readonly employeeService = inject(EmployeeService);
  private readonly toast = inject(ToastService);

  readonly pagedResult = signal<PagedResult<Employee> | null>(null);
  readonly summary = signal<EmployeeSummary | null>(null);
  readonly departments = signal<string[]>([]);
  readonly loading = signal(false);
  readonly deleting = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);
  readonly employeeToDelete = signal<Employee | null>(null);

  readonly showFilters = signal(false);
  readonly openActionRowId = signal<string | null>(null);
  readonly pageSizeMenuOpen = signal(false);

  readonly sortField = signal<SortField>('fullName');
  readonly sortDir = signal<'asc' | 'desc'>('asc');

  readonly sortedItems = computed(() => {
    const items = [...(this.pagedResult()?.items ?? [])];
    const field = this.sortField();
    const dir = this.sortDir() === 'asc' ? 1 : -1;

    return items.sort((a, b) => {
      if (field === 'baseMonthlySalary') {
        return (a.baseMonthlySalary - b.baseMonthlySalary) * dir;
      }
      return a[field].localeCompare(b[field]) * dir;
    });
  });

  page = 1;
  pageSize = 5;
  search = '';
  department = '';
  status: EmployeeStatus | '' = '';

  @HostListener('document:click')
  closeMenus(): void {
    this.openActionRowId.set(null);
    this.pageSizeMenuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.openActionRowId.set(null);
    this.pageSizeMenuOpen.set(false);
    this.employeeToDelete.set(null);
  }

  ngOnInit(): void {
    this.loadSummary();
    this.loadDepartments();
    this.loadEmployees();
  }

  toggleSort(field: SortField): void {
    if (this.sortField() === field) {
      this.sortDir.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortField.set(field);
      this.sortDir.set('asc');
    }
  }

  sortIcon(field: SortField): string {
    if (this.sortField() !== field) return 'bi-arrow-down-up opacity-50';
    return this.sortDir() === 'asc' ? 'bi-arrow-up text-primary' : 'bi-arrow-down text-primary';
  }

  toggleActionMenu(employeeId: string): void {
    this.pageSizeMenuOpen.set(false);
    this.openActionRowId.update((current) => (current === employeeId ? null : employeeId));
  }

  activeFilterCount(): number {
    let count = 0;
    if (this.department) count++;
    if (this.status) count++;
    return count;
  }

  pageNumbers(totalPages: number): number[] {
    const count = Math.max(1, totalPages);
    return Array.from({ length: count }, (_, i) => i + 1);
  }

  getInitials(fullName: string): string {
    return fullName
      .split(' ')
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');
  }

  applyFilters(): void {
    this.page = 1;
    this.loadEmployees();
  }

  resetFilters(): void {
    this.search = '';
    this.department = '';
    this.status = '';
    this.page = 1;
    this.loadEmployees();
  }

  goToPage(nextPage: number): void {
    this.page = nextPage;
    this.loadEmployees();
  }

  changePageSize(size: number): void {
    this.pageSize = size;
    this.page = 1;
    this.pageSizeMenuOpen.set(false);
    this.loadEmployees();
  }

  confirmDelete(employee: Employee): void {
    this.openActionRowId.set(null);
    this.employeeToDelete.set(employee);
  }

  executeDelete(): void {
    const target = this.employeeToDelete();
    if (!target) {
      return;
    }

    this.deleting.set(true);
    this.apiError.set(null);

    this.employeeService.delete(target.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.employeeToDelete.set(null);
        this.toast.show(`Deleted ${target.fullName}.`, 'info');
        this.loadSummary();
        this.loadEmployees();
        this.loadDepartments();
      },
      error: (err) => {
        this.deleting.set(false);
        this.employeeToDelete.set(null);
        this.apiError.set(parseApiError(err));
      }
    });
  }

  exportCsv(): void {
    const items = this.sortedItems();
    if (!items.length) return;

    const header = ['Full Name', 'Email', 'Job Title', 'Department', 'Hire Date', 'Base Monthly Salary', 'Status'];
    const rows = items.map((e) => [
      `"${e.fullName.replace(/"/g, '""')}"`,
      `"${e.email}"`,
      `"${e.jobTitle.replace(/"/g, '""')}"`,
      `"${e.department.replace(/"/g, '""')}"`,
      e.hireDate,
      e.baseMonthlySalary.toFixed(2),
      e.status
    ]);

    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `employees-page-${this.page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    this.toast.show('Exported current view to CSV.', 'success');
  }

  private loadEmployees(): void {
    this.loading.set(true);
    this.apiError.set(null);

    this.employeeService
      .getAll({
        page: this.page,
        pageSize: this.pageSize,
        search: this.search,
        department: this.department,
        status: this.status
      })
      .subscribe({
        next: (result) => {
          this.pagedResult.set(result);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.apiError.set(parseApiError(err));
        }
      });
  }

  private loadDepartments(): void {
    this.employeeService.getDepartments().subscribe({
      next: (depts) => this.departments.set(depts),
      error: () => {
        // Non-blocking
      }
    });
  }

  private loadSummary(): void {
    this.employeeService.getSummary().subscribe({
      next: (stats) => this.summary.set(stats),
      error: () => {
        // Non-blocking
      }
    });
  }
}
