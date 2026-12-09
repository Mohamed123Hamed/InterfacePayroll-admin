import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { AuditLog, PagedResult, ParsedApiError } from '../../core/models/api.models';
import { parseApiError } from '../../core/services/api-error.util';
import { AuditLogService } from '../../core/services/audit-log.service';
import { AuditDetailsComponent } from '../../shared/audit-details/audit-details.component';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';
import { PaginationComponent } from '../../shared/pagination/pagination.component';

@Component({
  selector: 'app-audit-log-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, DatePipe, ErrorAlertComponent, PaginationComponent, AuditDetailsComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <div class="d-flex align-items-center gap-3">
        <div class="page-icon-tile">
          <i class="bi bi-clock-history"></i>
        </div>
        <div>
          <h1 class="h4 fw-bold text-white mb-0">System Audit Logs</h1>
          <p class="small mb-0" style="color: var(--text-secondary);">
            Complete immutable activity trail across employees, users, roles, settings, and sign-ins.
          </p>
        </div>
      </div>

      <button type="button" class="btn btn-dark-ghost btn-sm px-3 py-2 d-inline-flex align-items-center gap-2" (click)="loadLogs()">
        <i class="bi bi-arrow-clockwise"></i> Refresh
      </button>
    </div>

    <app-error-alert [error]="error()" />

    <!-- Search & Filter Toolbar -->
    <div class="dark-card p-3 mb-4">
      <div class="row g-2 align-items-center">
        <div class="col-12 col-lg-5">
          <div class="input-group">
            <span class="input-group-text border-0" style="background: var(--accent-blue); color: #fff;">
              <i class="bi bi-search"></i>
            </span>
            <input
              type="text"
              class="form-control"
              placeholder="Search by user email, details, module, or action..."
              [ngModel]="search()"
              (ngModelChange)="onSearchChange($event)"
            />
          </div>
        </div>

        <div class="col-6 col-lg-3">
          <select class="form-select" [ngModel]="entityFilter()" (ngModelChange)="onEntityChange($event)">
            <option value="">All Modules</option>
            <option value="Employee">Employees</option>
            <option value="User">Users</option>
            <option value="Role">Roles</option>
            <option value="SystemSetting">System Settings</option>
            <option value="Auth">Authentication</option>
          </select>
        </div>

        <div class="col-6 col-lg-2">
          <select class="form-select" [ngModel]="actionFilter()" (ngModelChange)="onActionChange($event)">
            <option value="">All Actions</option>
            <option value="Created">Created</option>
            <option value="Updated">Updated</option>
            <option value="Deleted">Deleted</option>
            <option value="RoleAssigned">Role Assigned</option>
            <option value="RoleRemoved">Role Removed</option>
            <option value="Login">Login</option>
          </select>
        </div>

        <div class="col-12 col-lg-2">
          <button
            type="button"
            class="btn btn-dark-ghost w-100"
            [disabled]="!hasActiveFilters()"
            (click)="resetFilters()"
          >
            <i class="bi bi-x-circle me-1"></i>Reset
          </button>
        </div>
      </div>

      @if (hasActiveFilters()) {
        <div class="d-flex flex-wrap align-items-center gap-2 mt-3 pt-2 border-top" style="border-color: var(--border-subtle) !important;">
          <span class="small" style="color: var(--text-muted);">Active Filters:</span>
          @if (search().trim()) {
            <span class="status-pill pill-dept">
              Search: "{{ search() }}"
              <button type="button" class="btn-close btn-close-white ms-1" style="font-size: 0.55rem;" (click)="onSearchChange('')"></button>
            </span>
          }
          @if (entityFilter()) {
            <span class="status-pill pill-dept">
              Module: {{ entityFilter() }}
              <button type="button" class="btn-close btn-close-white ms-1" style="font-size: 0.55rem;" (click)="onEntityChange('')"></button>
            </span>
          }
          @if (actionFilter()) {
            <span class="status-pill pill-dept">
              Action: {{ actionFilter() }}
              <button type="button" class="btn-close btn-close-white ms-1" style="font-size: 0.55rem;" (click)="onActionChange('')"></button>
            </span>
          }
        </div>
      }
    </div>

    <!-- Audit Logs Data Grid -->
    <div class="dark-card overflow-hidden">
      <div class="table-responsive">
        <table class="table lumina-table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Timestamp (UTC)</th>
              <th>Module</th>
              <th>Action</th>
              <th>Performed By</th>
              <th>Changes / Details</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr>
                <td colspan="5" class="text-center py-5" style="color: var(--text-secondary);">
                  <div class="spinner-border spinner-border-sm text-primary me-2"></div>
                  Loading audit logs...
                </td>
              </tr>
            } @else if (paged().items.length === 0) {
              <tr>
                <td colspan="5" class="text-center py-5" style="color: var(--text-secondary);">
                  <i class="bi bi-clock-history fs-2 d-block mb-2 opacity-50"></i>
                  No audit events match your filters.
                </td>
              </tr>
            } @else {
              @for (log of paged().items; track log.id) {
                <tr>
                  <td class="text-nowrap small" style="color: var(--text-secondary);">
                    {{ log.timestampUtc | date: 'medium' }}
                  </td>
                  <td>
                    <span class="status-pill pill-dept">
                      <i class="bi" [class]="entityIcon(log.entityName)"></i>
                      {{ log.entityName }}
                    </span>
                  </td>
                  <td>
                    <span class="status-pill" [class]="actionBadgeClass(log.action)">
                      {{ log.action }}
                    </span>
                  </td>
                  <td class="small fw-medium text-light">{{ log.performedBy }}</td>
                  <td style="min-width: 320px; max-width: 520px;">
                    <app-audit-details [details]="log.details" [compact]="true" />
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      <app-pagination
        [page]="paged().page"
        [pageSize]="paged().pageSize"
        [totalCount]="paged().totalCount"
        [totalPages]="paged().totalPages"
        (pageChange)="goToPage($event)"
        (pageSizeChange)="changePageSize($event)"
      />
    </div>
  `
})
export class AuditLogListComponent implements OnInit {
  private readonly auditService = inject(AuditLogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly search$ = new Subject<string>();

  readonly loading = signal(false);
  readonly error = signal<ParsedApiError | null>(null);
  readonly search = signal('');
  readonly entityFilter = signal('');
  readonly actionFilter = signal('');
  readonly page = signal(1);
  readonly pageSize = signal(15);

  readonly paged = signal<PagedResult<AuditLog>>({
    items: [],
    page: 1,
    pageSize: 15,
    totalCount: 0,
    totalPages: 1,
    hasPreviousPage: false,
    hasNextPage: false
  });

  ngOnInit(): void {
    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.page.set(1);
        this.loadLogs();
      });

    this.loadLogs();
  }

  loadLogs(): void {
    this.loading.set(true);
    this.error.set(null);

    this.auditService
      .getAll({
        page: this.page(),
        pageSize: this.pageSize(),
        entityName: this.entityFilter() || undefined,
        action: this.actionFilter() || undefined,
        search: this.search().trim() || undefined
      })
      .subscribe({
        next: (res) => {
          this.paged.set(res);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(parseApiError(err));
          this.loading.set(false);
        }
      });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.search$.next(value);
  }

  onEntityChange(value: string): void {
    this.entityFilter.set(value);
    this.page.set(1);
    this.loadLogs();
  }

  onActionChange(value: string): void {
    this.actionFilter.set(value);
    this.page.set(1);
    this.loadLogs();
  }

  hasActiveFilters(): boolean {
    return !!(this.search().trim() || this.entityFilter() || this.actionFilter());
  }

  resetFilters(): void {
    this.search.set('');
    this.entityFilter.set('');
    this.actionFilter.set('');
    this.page.set(1);
    this.loadLogs();
  }

  goToPage(p: number): void {
    this.page.set(p);
    this.loadLogs();
  }

  changePageSize(size: number): void {
    this.pageSize.set(size);
    this.page.set(1);
    this.loadLogs();
  }

  actionBadgeClass(action: string): string {
    switch (action) {
      case 'Created':
      case 'Login':
        return 'pill-active';
      case 'Deleted':
      case 'RoleRemoved':
        return 'pill-inactive';
      default:
        return 'pill-dept';
    }
  }

  entityIcon(entityName: string): string {
    switch (entityName) {
      case 'Employee':
        return 'bi-people';
      case 'User':
        return 'bi-person-badge';
      case 'Role':
        return 'bi-shield-lock';
      case 'SystemSetting':
        return 'bi-gear';
      case 'Auth':
        return 'bi-key';
      default:
        return 'bi-journal-text';
    }
  }
}
