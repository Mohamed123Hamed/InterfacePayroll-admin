import { ChangeDetectionStrategy, Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RolesService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { parseApiError } from '../../core/services/api-error.util';
import { ParsedApiError, RoleItem } from '../../core/models/api.models';
import { ErrorAlertComponent } from '../../shared/error-alert/error-alert.component';
import { PaginationComponent } from '../../shared/pagination/pagination.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-role-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, FormsModule, RouterLink, ErrorAlertComponent, PaginationComponent, ConfirmDialogComponent],
  template: `
    <div>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="d-flex align-items-center gap-3">
          <div class="page-icon-tile"><i class="bi bi-shield-lock-fill"></i></div>
          <div>
            <h1 class="h4 fw-bold text-white mb-0">Roles &amp; Permissions</h1>
            <p class="small mb-0" style="color: var(--text-secondary);">Manage system roles and granular RBAC permissions.</p>
          </div>
        </div>

        <a routerLink="/roles/new" class="btn btn-primary d-inline-flex align-items-center gap-2 px-3 py-2">
          <i class="bi bi-plus-lg"></i>
          <span>Add Role</span>
        </a>
      </div>

      <app-error-alert [error]="apiError()" />

      <!-- Search Bar -->
      <div class="dark-card p-3 mb-4">
        <div class="row g-2 align-items-center">
          <div class="col-md-10">
            <div class="input-group">
              <input
                type="text"
                class="form-control"
                placeholder="Search roles by name, description, or permission..."
                [ngModel]="search()"
                (ngModelChange)="onSearch($event)"
              />
              <span class="btn btn-primary px-3"><i class="bi bi-search"></i></span>
            </div>
          </div>
          <div class="col-md-2">
            <button type="button" class="btn btn-dark-ghost w-100" (click)="resetSearch()">
              <i class="bi bi-arrow-counterclockwise me-1"></i>Reset
            </button>
          </div>
        </div>
      </div>

      <!-- Roles Standard Lumina Data Grid -->
      <div class="dark-card">
        <div class="table-responsive" style="overflow: visible;">
          <table class="table lumina-table table-hover">
            <thead>
              <tr>
                <th>Role Name</th>
                <th>Description</th>
                <th>Permissions</th>
                <th>Created At</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @if (loading()) {
                <tr>
                  <td colspan="5" class="text-center py-5" style="color: var(--text-secondary);">
                    <div class="spinner-border spinner-border-sm text-primary me-2"></div>Loading roles...
                  </td>
                </tr>
              } @else if (pagedRoles().length === 0) {
                <tr>
                  <td colspan="5" class="text-center py-5" style="color: var(--text-secondary);">No roles found.</td>
                </tr>
              } @else {
                @for (role of pagedRoles(); track role.id; let i = $index; let count = $count) {
                  <tr>
                    <td>
                      <a [routerLink]="['/roles', role.id]" class="text-decoration-none">
                        <span class="status-pill" [class.pill-dept]="role.name === 'HR'" [class.pill-active]="role.name !== 'HR'">
                          <i class="bi bi-shield-check"></i>{{ role.name }}
                        </span>
                      </a>
                    </td>
                    <td class="small text-light" style="max-width: 300px;">{{ role.description }}</td>
                    <td>
                      <div class="d-flex flex-wrap gap-1">
                        @for (perm of role.permissions.slice(0, 3); track perm) {
                          <span class="badge bg-dark border border-secondary text-info" style="font-size: 0.7rem;">{{ perm }}</span>
                        }
                        @if (role.permissions.length > 3) {
                          <span class="badge bg-primary" style="font-size: 0.7rem;">+{{ role.permissions.length - 3 }} more</span>
                        }
                      </div>
                    </td>
                    <td class="small" style="color: var(--text-secondary);">{{ role.createdAtUtc | date: 'mediumDate' }}</td>
                    <td class="text-end">
                      <div class="action-dropdown-wrapper" (click)="$event.stopPropagation()">
                        <button
                          type="button"
                          class="btn-row-action"
                          [class.open]="openRowId() === role.id"
                          (click)="toggleMenu(role.id)"
                        >
                          <span>Actions</span>
                          <i class="bi" [class.bi-chevron-down]="openRowId() !== role.id" [class.bi-chevron-up]="openRowId() === role.id"></i>
                        </button>
                        @if (openRowId() === role.id) {
                          <div class="action-dropdown-menu" [class.drop-up]="count >= 3 && i >= count - 2" style="min-width: 195px;">
                            <a
                              [routerLink]="['/roles', role.id]"
                              class="action-menu-item"
                              (click)="openRowId.set(null)"
                            >
                              <i class="bi bi-eye text-info"></i>
                              <span>View Details</span>
                            </a>
                            <a
                              [routerLink]="['/roles', role.id, 'edit']"
                              class="action-menu-item"
                              (click)="openRowId.set(null)"
                            >
                              <i class="bi bi-sliders text-primary"></i>
                              <span>Edit &amp; Permissions</span>
                            </a>
                            <a
                              [routerLink]="['/roles', role.id]"
                              [queryParams]="{ tab: 'audit' }"
                              class="action-menu-item"
                              (click)="openRowId.set(null)"
                            >
                              <i class="bi bi-clock-history text-warning"></i>
                              <span>Audit Log</span>
                            </a>
                            <div class="action-menu-divider"></div>
                            <button
                              type="button"
                              class="action-menu-item danger"
                              (click)="confirmDelete(role)"
                            >
                              <i class="bi bi-trash3"></i>
                              <span>Delete Role</span>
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

        <app-pagination
          [page]="page()"
          [pageSize]="pageSize()"
          [totalCount]="filteredRoles().length"
          [totalPages]="totalPages()"
          [loading]="loading()"
          (pageChange)="page.set($event)"
          (pageSizeChange)="changePageSize($event)"
        />
      </div>
    </div>

    <app-confirm-dialog
      [open]="roleToDelete() !== null"
      title="Delete Role"
      [message]="'Are you sure you want to delete the role ' + (roleToDelete()?.name ?? '') + '?'"
      confirmLabel="Delete"
      [busy]="deleting()"
      (confirmed)="executeDelete()"
      (cancelled)="roleToDelete.set(null)"
    />
  `
})
export class RoleListComponent implements OnInit {
  private readonly rolesService = inject(RolesService);
  private readonly toast = inject(ToastService);

  readonly roles = signal<RoleItem[]>([]);
  readonly loading = signal(false);
  readonly deleting = signal(false);
  readonly apiError = signal<ParsedApiError | null>(null);
  readonly openRowId = signal<string | null>(null);
  readonly roleToDelete = signal<RoleItem | null>(null);

  readonly search = signal('');
  readonly page = signal(1);
  readonly pageSize = signal(10);

  readonly filteredRoles = computed(() => {
    const term = this.search().trim().toLowerCase();
    if (!term) return this.roles();
    return this.roles().filter(
      (r) =>
        r.name.toLowerCase().includes(term) ||
        r.description.toLowerCase().includes(term) ||
        r.permissions.some((p) => p.toLowerCase().includes(term))
    );
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredRoles().length / this.pageSize()))
  );

  readonly pagedRoles = computed(() => {
    const start = (this.page() - 1) * this.pageSize();
    return this.filteredRoles().slice(start, start + this.pageSize());
  });

  @HostListener('document:click')
  closeMenus(): void {
    this.openRowId.set(null);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.openRowId.set(null);
    this.roleToDelete.set(null);
  }

  ngOnInit(): void {
    this.loadRoles();
  }

  onSearch(val: string): void {
    this.search.set(val);
    this.page.set(1);
  }

  resetSearch(): void {
    this.search.set('');
    this.page.set(1);
  }

  changePageSize(size: number): void {
    this.pageSize.set(size);
    this.page.set(1);
  }

  toggleMenu(id: string): void {
    this.openRowId.update((curr) => (curr === id ? null : id));
  }

  confirmDelete(role: RoleItem): void {
    this.openRowId.set(null);
    this.roleToDelete.set(role);
  }

  executeDelete(): void {
    const target = this.roleToDelete();
    if (!target) return;
    this.deleting.set(true);
    this.apiError.set(null);

    this.rolesService.delete(target.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.roleToDelete.set(null);
        this.toast.show(`Deleted role '${target.name}'.`, 'info');
        this.loadRoles();
      },
      error: (err) => {
        this.deleting.set(false);
        this.roleToDelete.set(null);
        this.apiError.set(parseApiError(err));
      }
    });
  }

  private loadRoles(): void {
    this.loading.set(true);
    this.rolesService.getAll().subscribe({
      next: (r) => {
        this.roles.set(r);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.apiError.set(parseApiError(err));
      }
    });
  }
}
