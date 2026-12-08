import { Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RolesService, UsersService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { parseApiError } from '../../core/services/api-error.util';
import { PagedResult, ParsedApiError, RoleItem, UserItem } from '../../core/models/api.models';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [DatePipe, FormsModule, ReactiveFormsModule, ErrorAlertComponent],
  template: `
    <div>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="d-flex align-items-center gap-3">
          <div class="page-icon-tile"><i class="bi bi-person-badge-fill"></i></div>
          <div>
            <h1 class="h4 fw-bold text-white mb-0">Users</h1>
            <p class="small mb-0" style="color: #94a3b8;">Manage system accounts, role assignments, and access control.</p>
          </div>
        </div>

        <button type="button" class="btn btn-primary d-inline-flex align-items-center gap-2 px-3 py-2" (click)="openCreateModal()">
          <i class="bi bi-person-plus-fill"></i>
          <span>Add User</span>
        </button>
      </div>

      <app-error-alert [error]="apiError()" />

      <!-- Search Bar -->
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

      <!-- Users Table -->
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
                  <td colspan="5" class="text-center py-5" style="color: #94a3b8;">
                    <div class="spinner-border spinner-border-sm text-primary me-2"></div>Loading users...
                  </td>
                </tr>
              } @else if (pagedResult()?.items?.length === 0) {
                <tr>
                  <td colspan="5" class="text-center py-5" style="color: #94a3b8;">No users found.</td>
                </tr>
              } @else {
                @for (u of pagedResult()?.items ?? []; track u.id) {
                  <tr>
                    <td>
                      <div class="d-flex align-items-center gap-3">
                        <div class="avatar-circle">{{ getInitials(u.fullName) }}</div>
                        <span class="fw-semibold text-white">{{ u.fullName }}</span>
                      </div>
                    </td>
                    <td style="color: #cbd5e1;">{{ u.email }}</td>
                    <td>
                      <span class="status-pill" [class.pill-dept]="u.role === 'HR'" [class.pill-active]="u.role !== 'HR'">
                        <i class="bi bi-shield-check"></i>{{ u.role }}
                      </span>
                    </td>
                    <td class="small" style="color: #94a3b8;">{{ u.createdAtUtc | date: 'mediumDate' }}</td>
                    <td class="text-end">
                      <div class="action-dropdown-wrapper" (click)="$event.stopPropagation()">
                        <button
                          type="button"
                          class="btn-row-action"
                          [class.open]="openRowId() === u.id"
                          (click)="toggleMenu(u.id)"
                        >
                          <span>Actions</span>
                          <i class="bi bi-chevron-down"></i>
                        </button>
                        @if (openRowId() === u.id) {
                          <div class="action-dropdown-menu" style="min-width: 150px;">
                            <button type="button" class="action-menu-item danger" (click)="deleteUser(u)">
                              <i class="bi bi-trash3"></i><span>Delete</span>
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
      </div>
    </div>

    <!-- Add User Modal -->
    @if (createModalOpen()) {
      <div class="modal-backdrop fade show"></div>
      <div class="modal fade show d-block" tabindex="-1">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content dark-modal-content shadow-lg">
            <div class="modal-header border-bottom" style="border-color: var(--border-subtle) !important;">
              <h5 class="modal-title fw-bold text-white">Add System User</h5>
              <button type="button" class="btn-close btn-close-white" (click)="createModalOpen.set(false)"></button>
            </div>
            <form [formGroup]="form" (ngSubmit)="submitCreate()" novalidate>
              <div class="modal-body d-flex flex-column gap-3">
                <div>
                  <label class="form-label">Full Name *</label>
                  <input type="text" class="form-control" formControlName="fullName" />
                </div>
                <div>
                  <label class="form-label">Email *</label>
                  <input type="email" class="form-control" formControlName="email" />
                </div>
                <div>
                  <label class="form-label">Password * (min 6 chars)</label>
                  <input type="password" class="form-control" formControlName="password" />
                </div>
                <div>
                  <label class="form-label">Role *</label>
                  <select class="form-select" formControlName="role">
                    @for (r of roles(); track r.id) {
                      <option [value]="r.name">{{ r.name }}</option>
                    }
                  </select>
                </div>
              </div>
              <div class="modal-footer border-top" style="border-color: var(--border-subtle) !important;">
                <button type="button" class="btn btn-dark-ghost" (click)="createModalOpen.set(false)">Cancel</button>
                <button type="submit" class="btn btn-primary" [disabled]="saving() || form.invalid">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    }
  `
})
export class UserListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly usersService = inject(UsersService);
  private readonly rolesService = inject(RolesService);
  private readonly toast = inject(ToastService);

  readonly pagedResult = signal<PagedResult<UserItem> | null>(null);
  readonly roles = signal<RoleItem[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);
  readonly openRowId = signal<string | null>(null);
  readonly createModalOpen = signal(false);

  page = 1;
  search = '';
  roleFilter = '';

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: ['HR', [Validators.required]]
  });

  @HostListener('document:click')
  closeMenus(): void {
    this.openRowId.set(null);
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

  openCreateModal(): void {
    this.form.reset({ fullName: '', email: '', password: '', role: 'HR' });
    this.apiError.set(null);
    this.createModalOpen.set(true);
  }

  submitCreate(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.usersService.create(this.form.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        this.createModalOpen.set(false);
        this.toast.show('User created successfully.', 'success');
        this.loadUsers();
      },
      error: (err) => {
        this.saving.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }

  deleteUser(user: UserItem): void {
    this.openRowId.set(null);
    this.usersService.delete(user.id).subscribe({
      next: () => {
        this.toast.show(`Deleted user ${user.email}.`, 'info');
        this.loadUsers();
      },
      error: (err) => this.apiError.set(parseApiError(err))
    });
  }

  private loadUsers(): void {
    this.loading.set(true);
    this.apiError.set(null);
    this.usersService.getAll(this.page, 10, this.search, this.roleFilter).subscribe({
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
