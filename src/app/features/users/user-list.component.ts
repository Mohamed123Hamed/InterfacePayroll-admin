import { ChangeDetectionStrategy, Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RolesService, UsersService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { parseApiError } from '../../core/services/api-error.util';
import { PagedResult, ParsedApiError, RoleItem, UserItem } from '../../core/models/api.models';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';
import { PaginationComponent } from '../../shared/pagination/pagination.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-user-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, FormsModule, RouterLink, ErrorAlertComponent, PaginationComponent, ConfirmDialogComponent],
  template: `
    <div>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="d-flex align-items-center gap-3">
          <div class="page-icon-tile"><i class="bi bi-person-badge-fill"></i></div>
          <div>
            <h1 class="h4 fw-bold text-white mb-0">Users</h1>
            <p class="small mb-0" style="color: var(--text-secondary);">Manage system accounts, role assignments, and access control.</p>
          </div>
        </div>

        <a routerLink="/users/new" class="btn btn-primary d-inline-flex align-items-center gap-2 px-3 py-2">
          <i class="bi bi-person-plus-fill"></i>
          <span>Add User</span>
        </a>
      </div>

      <app-error-alert [error]="apiError()" />

      <!-- Search & Role Filter -->
      <div class="dark-card p-3 mb-4">
        <div class="row g-2 align-items-center">
          <div class="col-md-7">
            <div class="input-group">
              <input
                type="text"
                class="form-control"
                placeholder="Search by full name or email..."
                [(ngModel)]="search"
                (keyup.enter)="applyFilters()"
              />
              <button type="button" class="btn btn-primary px-3" (click)="applyFilters()">
                <i class="bi bi-search"></i>
              </button>
            </div>
          </div>
          <div class="col-md-3">
            <select class="form-select" [(ngModel)]="roleFilter" (change)="applyFilters()">
              <option value="">All Roles</option>
              <option value="Unassigned">Unassigned</option>
              @for (r of roles(); track r.id) {
                <option [value]="r.name">{{ r.name }}</option>
              }
            </select>
          </div>
          <div class="col-md-2">
            <button type="button" class="btn btn-dark-ghost w-100" (click)="resetFilters()">
              <i class="bi bi-arrow-counterclockwise me-1"></i>Reset
            </button>
          </div>
        </div>
      </div>

      <!-- Users Data Grid -->
      <div class="dark-card">
        <div class="table-responsive" style="overflow: visible;">
          <table class="table lumina-table table-hover">
            <thead>
              <tr>
                <th>Full Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Created At</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @if (loading()) {
                <tr>
                  <td colspan="5" class="text-center py-5" style="color: var(--text-secondary);">
                    <div class="spinner-border spinner-border-sm text-primary me-2"></div>Loading users...
                  </td>
                </tr>
              } @else if (pagedResult()?.items?.length === 0) {
                <tr>
                  <td colspan="5" class="text-center py-5" style="color: var(--text-secondary);">No users found.</td>
                </tr>
              } @else {
                @for (u of pagedResult()?.items ?? []; track u.id; let i = $index; let count = $count) {
                  <tr>
                    <td>
                      <div class="d-flex align-items-center gap-3">
                        <div class="avatar-circle">{{ getInitials(u.fullName) }}</div>
                        <span class="fw-semibold text-white">{{ u.fullName }}</span>
                      </div>
                    </td>
                    <td class="text-light">{{ u.email }}</td>
                    <td>
                      <span
                        class="status-pill"
                        [class.pill-dept]="u.role === 'HR'"
                        [class.pill-active]="u.role !== 'HR' && u.role !== 'Unassigned'"
                        [class.pill-inactive]="u.role === 'Unassigned'"
                      >
                        <i class="bi" [class.bi-shield-check]="u.role !== 'Unassigned'" [class.bi-shield-slash]="u.role === 'Unassigned'"></i>
                        {{ u.role }}
                      </span>
                    </td>
                    <td class="small" style="color: var(--text-secondary);">{{ u.createdAtUtc | date: 'mediumDate' }}</td>
                    <td class="text-end">
                      <div class="action-dropdown-wrapper" (click)="$event.stopPropagation()">
                        <button
                          type="button"
                          class="btn-row-action"
                          [class.open]="openRowId() === u.id"
                          (click)="toggleMenu(u.id)"
                        >
                          <span>Actions</span>
                          <i class="bi" [class.bi-chevron-down]="openRowId() !== u.id" [class.bi-chevron-up]="openRowId() === u.id"></i>
                        </button>
                        @if (openRowId() === u.id) {
                          <div class="action-dropdown-menu" [class.drop-up]="count >= 4 && i >= count - 2" style="min-width: 205px;">
                            <a
                              [routerLink]="['/users', u.id]"
                              class="action-menu-item"
                              (click)="openRowId.set(null)"
                            >
                              <i class="bi bi-eye text-info"></i>
                              <span>View Details</span>
                            </a>
                            <a
                              [routerLink]="['/users', u.id, 'edit']"
                              class="action-menu-item"
                              (click)="openRowId.set(null)"
                            >
                              <i class="bi bi-pencil-square text-primary"></i>
                              <span>Edit User</span>
                            </a>
                            <a
                              [routerLink]="['/users', u.id]"
                              [queryParams]="{ tab: 'audit' }"
                              class="action-menu-item"
                              (click)="openRowId.set(null)"
                            >
                              <i class="bi bi-clock-history text-warning"></i>
                              <span>Audit Log</span>
                            </a>

                            <div class="action-menu-divider"></div>
                            <div class="px-3 py-1" style="font-size: 0.7rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em;">
                              Assign Role
                            </div>
                            @for (r of roles(); track r.id) {
                              <button
                                type="button"
                                class="action-menu-item justify-content-between"
                                (click)="assignRole(u, r.name)"
                              >
                                <span class="d-flex align-items-center gap-2">
                                  <i class="bi bi-shield-plus text-info"></i>
                                  <span>{{ r.name }}</span>
                                </span>
                                @if (u.role === r.name) {
                                  <i class="bi bi-check2 text-success"></i>
                                }
                              </button>
                            }

                            @if (u.role !== 'Unassigned') {
                              <button
                                type="button"
                                class="action-menu-item"
                                style="color: #fbbf24;"
                                (click)="assignRole(u, null)"
                              >
                                <i class="bi bi-shield-minus"></i>
                                <span>Remove Role</span>
                              </button>
                            }

                            <div class="action-menu-divider"></div>
                            <button type="button" class="action-menu-item danger" (click)="confirmDelete(u)">
                              <i class="bi bi-trash3"></i><span>Delete User</span>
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

        @if (pagedResult(); as result) {
          <app-pagination
            [page]="result.page"
            [pageSize]="result.pageSize"
            [totalCount]="result.totalCount"
            [totalPages]="result.totalPages"
            [loading]="loading()"
            (pageChange)="goToPage($event)"
            (pageSizeChange)="changePageSize($event)"
          />
        }
      </div>
    </div>

    <app-confirm-dialog
      [open]="userToDelete() !== null"
      title="Delete User"
      [message]="'Are you sure you want to delete ' + (userToDelete()?.fullName ?? '') + ' (' + (userToDelete()?.email ?? '') + ')?'"
      confirmLabel="Delete"
      [busy]="deleting()"
      (confirmed)="executeDelete()"
      (cancelled)="userToDelete.set(null)"
    />
  `
})
export class UserListComponent implements OnInit {
  private readonly usersService = inject(UsersService);
  private readonly rolesService = inject(RolesService);
  private readonly toast = inject(ToastService);

  readonly pagedResult = signal<PagedResult<UserItem> | null>(null);
  readonly roles = signal<RoleItem[]>([]);
  readonly loading = signal(false);
  readonly deleting = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);
  readonly openRowId = signal<string | null>(null);
  readonly userToDelete = signal<UserItem | null>(null);

  page = 1;
  pageSize = 10;
  search = '';
  roleFilter = '';

  @HostListener('document:click')
  closeMenus(): void {
    this.openRowId.set(null);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.openRowId.set(null);
    this.userToDelete.set(null);
  }

  ngOnInit(): void {
    this.rolesService.getAll().subscribe({ next: (r) => this.roles.set(r) });
    this.loadUsers();
  }

  toggleMenu(id: string): void {
    this.openRowId.update((curr) => (curr === id ? null : id));
  }

  getInitials(name: string): string {
    return name.split(' ').slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('');
  }

  applyFilters(): void {
    this.page = 1;
    this.loadUsers();
  }

  resetFilters(): void {
    this.search = '';
    this.roleFilter = '';
    this.page = 1;
    this.loadUsers();
  }

  goToPage(nextPage: number): void {
    this.page = nextPage;
    this.loadUsers();
  }

  changePageSize(size: number): void {
    this.pageSize = size;
    this.page = 1;
    this.loadUsers();
  }

  assignRole(user: UserItem, roleName: string | null): void {
    this.openRowId.set(null);
    this.usersService.assignRole(user.id, roleName).subscribe({
      next: () => {
        this.toast.show(
          roleName ? `Assigned role '${roleName}' to ${user.fullName}.` : `Removed role from ${user.fullName}.`,
          'success'
        );
        this.loadUsers();
      },
      error: (err) => this.apiError.set(parseApiError(err))
    });
  }

  confirmDelete(user: UserItem): void {
    this.openRowId.set(null);
    this.userToDelete.set(user);
  }

  executeDelete(): void {
    const target = this.userToDelete();
    if (!target) return;
    this.deleting.set(true);
    this.usersService.delete(target.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.userToDelete.set(null);
        this.toast.show(`Deleted user ${target.email}.`, 'info');
        if ((this.pagedResult()?.items.length ?? 0) <= 1 && this.page > 1) {
          this.page--;
        }
        this.loadUsers();
      },
      error: (err) => {
        this.deleting.set(false);
        this.userToDelete.set(null);
        this.apiError.set(parseApiError(err));
      }
    });
  }

  private loadUsers(): void {
    this.loading.set(true);
    this.apiError.set(null);
    this.usersService.getAll(this.page, this.pageSize, this.search, this.roleFilter).subscribe({
      next: (res) => {
        this.pagedResult.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }
}
