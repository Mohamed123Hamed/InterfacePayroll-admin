import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { AuditLog } from '../../core/models/api.models';
import { AuditLogService } from '../../core/services/audit-log.service';

@Component({
  selector: 'app-audit-timeline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe],
  template: `
    <section [attr.id]="anchorId()" class="dark-card overflow-hidden">
      <div class="p-3 px-4 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2" style="border-color: var(--border-subtle) !important;">
        <div class="fw-semibold text-white d-flex align-items-center gap-2">
          <i class="bi bi-clock-history text-primary"></i>
          <span>{{ title() }}</span>
          <span class="badge bg-dark border border-secondary text-info">{{ logs().length }}</span>
        </div>
        <span class="small" style="color: var(--text-secondary);">Newest events first</span>
      </div>

      @if (loading()) {
        <div class="p-5 text-center" style="color: var(--text-secondary);">
          <div class="spinner-border spinner-border-sm text-primary me-2"></div>
          Loading audit history...
        </div>
      } @else if (logs().length === 0) {
        <div class="p-5 text-center" style="color: var(--text-secondary);">
          <i class="bi bi-journal-text fs-2 d-block mb-2 opacity-50"></i>
          No audit log entries recorded for this record yet.
        </div>
      } @else {
        <div class="table-responsive">
          <table class="table lumina-table table-hover mb-0">
            <thead>
              <tr>
                <th>Action</th>
                <th>Performed By</th>
                <th>Changes / Details</th>
                <th class="text-end">Timestamp (UTC)</th>
              </tr>
            </thead>
            <tbody>
              @for (log of logs(); track log.id) {
                <tr>
                  <td>
                    <span class="status-pill" [class]="actionBadgeClass(log.action)">
                      <i class="bi" [class]="actionIcon(log.action)"></i>
                      {{ log.action }}
                    </span>
                  </td>
                  <td class="text-light fw-medium">{{ log.performedBy }}</td>
                  <td class="small text-light" style="max-width: 440px;">{{ log.details }}</td>
                  <td class="text-end small" style="color: var(--text-secondary); white-space: nowrap;">
                    {{ log.timestampUtc | date: 'medium' }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `
})
export class AuditTimelineComponent {
  private readonly auditService = inject(AuditLogService);

  readonly entityName = input.required<string>();
  readonly entityId = input.required<string | null | undefined>();
  readonly title = input('Audit Log');
  readonly anchorId = input('audit-log');
  readonly refreshKey = input(0);

  readonly logs = signal<AuditLog[]>([]);
  readonly loading = signal(false);

  constructor() {
    effect(() => {
      const entity = this.entityName();
      const id = this.entityId();
      this.refreshKey();

      if (!entity || !id) {
        this.logs.set([]);
        return;
      }

      this.loading.set(true);
      this.auditService.getByEntity(entity, id).subscribe({
        next: (items) => {
          this.logs.set(items);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      });
    });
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

  actionIcon(action: string): string {
    switch (action) {
      case 'Created':
        return 'bi-plus-circle-fill';
      case 'Deleted':
        return 'bi-trash3-fill';
      case 'RoleAssigned':
        return 'bi-person-check-fill';
      case 'RoleRemoved':
        return 'bi-person-dash-fill';
      case 'Login':
        return 'bi-box-arrow-in-right';
      default:
        return 'bi-pencil-fill';
    }
  }
}
