import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EmployeeService } from '../../core/services/employee.service';
import { parseApiError } from '../../core/services/api-error.util';
import { Employee, EmployeeStatus, PagedResult, ParsedApiError } from '../../core/models/api.models';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';

@Component({
  selector: 'app-employee-list',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink, ErrorAlertComponent],
  template: `
    <div class="container py-4">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 class="h3 fw-bold mb-1">Employees</h1>
          <p class="text-muted mb-0 small">Manage employee records and generate monthly payslips.</p>
        </div>
        <a routerLink="/employees/new" class="btn btn-primary">
          <i class="bi bi-person-plus-fill me-2"></i>Add Employee
        </a>
      </div>

      <app-error-alert [error]="apiError()" />

      <!-- Filters Card -->
      <div class="card border-0 shadow-sm mb-4">
        <div class="card-body">
          <div class="row g-3 align-items-end">
            <div class="col-md-5">
              <label class="form-label small fw-medium text-muted">Search</label>
              <div class="input-group">
                <span class="input-group-text bg-white"><i class="bi bi-search text-muted"></i></span>
                <input
                  type="text"
                  class="form-control"
                  placeholder="Name, email, or job title..."
                  [(ngModel)]="search"
                  (keyup.enter)="applyFilters()"
                />
              </div>
            </div>

            <div class="col-md-3">
              <label class="form-label small fw-medium text-muted">Department</label>
              <select class="form-select" [(ngModel)]="department" (change)="applyFilters()">
                <option value="">All Departments</option>
                @for (dept of departments(); track dept) {
                  <option [value]="dept">{{ dept }}</option>
                }
              </select>
            </div>

            <div class="col-md-2">
              <label class="form-label small fw-medium text-muted">Status</label>
              <select class="form-select" [(ngModel)]="status" (change)="applyFilters()">
                <option value="">All</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div class="col-md-2 d-flex gap-2">
              <button type="button" class="btn btn-primary flex-grow-1" (click)="applyFilters()">Filter</button>
              <button type="button" class="btn btn-outline-secondary" title="Reset" (click)="resetFilters()">
                <i class="bi bi-arrow-counterclockwise"></i>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Table Card -->
      <div class="card border-0 shadow-sm">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>Employee</th>
                <th>Job Title</th>
                <th>Department</th>
                <th>Hire Date</th>
                <th class="text-end">Base Salary</th>
                <th class="text-center">Status</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @if (loading()) {
                <tr>
                  <td colspan="7" class="text-center py-5 text-muted">
                    <div class="spinner-border spinner-border-sm me-2"></div>Loading employees...
                  </td>
                </tr>
              } @else if (pagedResult()?.items?.length === 0) {
                <tr>
                  <td colspan="7" class="text-center py-5 text-muted">
                    <i class="bi bi-inbox fs-2 d-block mb-2"></i>
                    No employees found matching your filters.
                  </td>
                </tr>
              } @else {
                @for (emp of pagedResult()?.items ?? []; track emp.id) {
                  <tr>
                    <td>
                      <div class="fw-semibold">{{ emp.fullName }}</div>
                      <div class="small text-muted">{{ emp.email }}</div>
                    </td>
                    <td>{{ emp.jobTitle }}</td>
                    <td><span class="badge bg-light text-dark border">{{ emp.department }}</span></td>
                    <td>{{ emp.hireDate | date: 'mediumDate' }}</td>
                    <td class="text-end fw-medium">{{ emp.baseMonthlySalary | currency: 'USD':'symbol':'1.2-2' }}</td>
                    <td class="text-center">
                      <span
                        class="badge rounded-pill"
                        [class.text-bg-success]="emp.status === 'Active'"
                        [class.text-bg-secondary]="emp.status === 'Inactive'"
                      >
                        {{ emp.status }}
                      </span>
                    </td>
                    <td class="text-end text-nowrap">
                      <div class="btn-group btn-group-sm flex-nowrap">
                        <a
                          [routerLink]="['/employees', emp.id, 'payslip']"
                          class="btn btn-outline-primary text-nowrap"
                          title="View Payslip"
                        >
                          <i class="bi bi-receipt me-1"></i>Payslip
                        </a>
                        <a
                          [routerLink]="['/employees', emp.id, 'edit']"
                          class="btn btn-outline-secondary"
                          title="Edit Employee"
                        >
                          <i class="bi bi-pencil"></i>
                        </a>
                        <button
                          type="button"
                          class="btn btn-outline-danger"
                          title="Delete Employee"
                          (click)="confirmDelete(emp)"
                        >
                          <i class="bi bi-trash"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>

        <!-- Pagination Footer -->
        @if (pagedResult(); as result) {
          <div class="card-footer bg-white d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
            <div class="small text-muted">
              Showing <strong>{{ result.items.length }}</strong> of <strong>{{ result.totalCount }}</strong> employees
              (Page {{ result.page }} of {{ result.totalPages || 1 }})
            </div>
            <div class="btn-group btn-group-sm">
              <button
                type="button"
                class="btn btn-outline-secondary"
                [disabled]="!result.hasPreviousPage || loading()"
                (click)="goToPage(result.page - 1)"
              >
                <i class="bi bi-chevron-left"></i> Previous
              </button>
              <button
                type="button"
                class="btn btn-outline-secondary"
                [disabled]="!result.hasNextPage || loading()"
                (click)="goToPage(result.page + 1)"
              >
                Next <i class="bi bi-chevron-right"></i>
              </button>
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
          <div class="modal-content border-0 shadow">
            <div class="modal-header">
              <h5 class="modal-title fw-bold">Delete Employee</h5>
              <button type="button" class="btn-close" (click)="employeeToDelete.set(null)"></button>
            </div>
            <div class="modal-body">
              Are you sure you want to permanently delete <strong>{{ target.fullName }}</strong> ({{ target.email }})?
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline-secondary" (click)="employeeToDelete.set(null)">Cancel</button>
              <button type="button" class="btn btn-danger" [disabled]="deleting()" (click)="executeDelete()">
                @if (deleting()) {
                  <span class="spinner-border spinner-border-sm me-1"></span>Deleting...
                } @else {
                  Delete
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

  readonly pagedResult = signal<PagedResult<Employee> | null>(null);
  readonly departments = signal<string[]>([]);
  readonly loading = signal(false);
  readonly deleting = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);
  readonly employeeToDelete = signal<Employee | null>(null);

  page = 1;
  readonly pageSize = 5;
  search = '';
  department = '';
  status: EmployeeStatus | '' = '';

  ngOnInit(): void {
    this.loadDepartments();
    this.loadEmployees();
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

  confirmDelete(employee: Employee): void {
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
        // Non-blocking: main list handles connection errors.
      }
    });
  }
}
