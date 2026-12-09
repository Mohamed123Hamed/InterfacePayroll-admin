import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { AuditLog } from '../../core/models/api.models';
import { AuditLogService } from '../../core/services/audit-log.service';
import { AuditDetailsComponent } from '../audit-details/audit-details.component';

@Component({
  selector: 'app-audit-timeline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, AuditDetailsComponent],
  template: `
    <section [attr.id]="anchorId()" class="dark-card overflow-hidden">
      <!-- Header -->
      <div class="p-3 px-4 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2" style="border-color: var(--border-subtle) !important;">
        <div class="d-flex align-items-center gap-2">
          <span class="audit-header-icon">
            <i class="bi bi-clock-history"></i>
          </span>
          <div>
            <div class="fw-semibold text-white d-flex align-items-center gap-2">
              <span>{{ title() }}</span>
              <span class="status-pill pill-dept py-0 px-2" style="font-size: 0.72rem;">
                {{ logs().length }} {{ logs().length === 1 ? 'event' : 'events' }}
              </span>
            </div>
            <div class="small" style="color: var(--text-secondary); font-size: 0.76rem;">
              Chronological activity history &middot; Newest first
            </div>
          </div>
        </div>
      </div>

      <!-- Body -->
      <div class="p-4">
        @if (loading()) {
          <div class="py-4 text-center" style="color: var(--text-secondary);">
            <div class="spinner-border spinner-border-sm text-primary me-2"></div>
            Loading audit history...
          </div>
        } @else if (logs().length === 0) {
          <div class="py-4 text-center" style="color: var(--text-secondary);">
            <i class="bi bi-journal-text fs-2 d-block mb-2 opacity-50"></i>
            No audit log entries recorded for this record yet.
          </div>
        } @else {
          <div class="audit-timeline">
            @for (log of logs(); track log.id; let isLast = $last) {
              <div class="audit-timeline-item" [class.is-last]="isLast">
                <!-- Timeline Node -->
                <div class="audit-node" [class]="nodeClass(log.action)">
                  <i class="bi" [class]="actionIcon(log.action)"></i>
                </div>

                <!-- Event Card -->
                <div class="audit-card">
                  <!-- Top Metadata Row -->
                  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                    <div class="d-flex flex-wrap align-items-center gap-2">
                      <span class="status-pill py-0 px-2" [class]="actionBadgeClass(log.action)" style="font-size: 0.74rem;">
                        {{ formatActionLabel(log.action) }}
                      </span>
                      <span class="audit-actor-chip">
                        <span class="audit-actor-avatar">{{ initials(log.performedBy) }}</span>
                        <span>{{ log.performedBy }}</span>
                      </span>
                    </div>

                    <div class="d-flex align-items-center gap-2 small" style="color: var(--text-secondary); font-size: 0.78rem;">
                      <i class="bi bi-calendar3"></i>
                      <span>{{ log.timestampUtc | date: 'MMM d, y · h:mm a' }}</span>
                    </div>
                  </div>

                  <!-- Parsed Field Diffs, Key-Value Chips, or Clean Narrative -->
                  <app-audit-details [details]="log.details" />
                </div>
              </div>
            }
          </div>
        }
      </div>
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

  formatActionLabel(action: string): string {
    switch (action) {
      case 'RoleAssigned':
        return 'Role Assigned';
      case 'RoleRemoved':
        return 'Role Removed';
      default:
        return action;
    }
  }

  initials(emailOrName: string): string {
    const clean = (emailOrName || 'S').split('@')[0];
    const parts = clean.split(/[.\s_-]+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }

  nodeClass(action: string): string {
    switch (action) {
      case 'Created':
      case 'Login':
        return 'node-success';
      case 'Deleted':
      case 'RoleRemoved':
        return 'node-danger';
      case 'RoleAssigned':
        return 'node-violet';
      default:
        return 'node-info';
    }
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
        return 'bi-plus-lg';
      case 'Deleted':
        return 'bi-trash3';
      case 'RoleAssigned':
        return 'bi-person-check';
      case 'RoleRemoved':
        return 'bi-person-dash';
      case 'Login':
        return 'bi-box-arrow-in-right';
      default:
        return 'bi-pencil';
    }
  }
}
