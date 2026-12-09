import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

interface ParsedDiff {
  field: string;
  oldValue: string;
  newValue: string;
}

interface ParsedKeyValue {
  key: string;
  value: string;
}

@Component({
  selector: 'app-audit-details',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (diffs().length > 0) {
      <div class="d-flex flex-column gap-1">
        @for (diff of diffs(); track diff.field + diff.newValue) {
          <div class="audit-diff-row" [class.compact]="compact()">
            <span class="audit-diff-field">{{ diff.field }}</span>
            <div class="d-flex flex-wrap align-items-center gap-1">
              <span class="audit-diff-old">{{ diff.oldValue }}</span>
              <i class="bi bi-arrow-right audit-diff-arrow"></i>
              <span class="audit-diff-new">{{ diff.newValue }}</span>
            </div>
          </div>
        }
      </div>
    } @else if (keyValues().items.length > 0) {
      <div>
        @if (keyValues().prefix) {
          <div class="small fw-medium mb-1" style="color: var(--text-primary);">{{ keyValues().prefix }}</div>
        }
        <div class="d-flex flex-wrap gap-1">
          @for (kv of keyValues().items; track kv.key) {
            <span class="audit-kv-chip">
              <span class="audit-kv-key">{{ kv.key }}:</span>
              <span class="audit-kv-val">{{ kv.value }}</span>
            </span>
          }
        </div>
      </div>
    } @else {
      <div class="d-flex flex-wrap align-items-center gap-2 small text-light" style="line-height: 1.5;">
        @if (narrative().codeBadge) {
          <span class="badge bg-dark border border-secondary text-info font-monospace" style="font-size: 0.72rem;">
            {{ narrative().codeBadge }}
          </span>
        }
        <span>{{ narrative().text }}</span>
      </div>
    }
  `
})
export class AuditDetailsComponent {
  readonly details = input.required<string>();
  readonly compact = input(false);

  readonly diffs = computed<ParsedDiff[]>(() => {
    const raw = this.details() || '';
    if (!raw.includes('->')) return [];

    const parts = raw.split(';').map((s) => s.trim()).filter(Boolean);
    const items: ParsedDiff[] = [];

    for (const part of parts) {
      const match = /^([^:]+):\s*(.+?)\s*->\s*(.+)$/.exec(part);
      if (match) {
        items.push({
          field: match[1].trim(),
          oldValue: match[2].trim().replace(/^'|'$/g, ''),
          newValue: match[3].trim().replace(/^'|'$/g, '')
        });
      }
    }

    return items.length === parts.length ? items : [];
  });

  readonly keyValues = computed<{ prefix: string; items: ParsedKeyValue[] }>(() => {
    const raw = this.details() || '';
    if (this.diffs().length > 0 || !raw.includes('=')) {
      return { prefix: '', items: [] };
    }

    const colonIdx = raw.indexOf(':');
    const prefix = colonIdx > 0 ? raw.slice(0, colonIdx).trim() : '';
    const body = (colonIdx > 0 ? raw.slice(colonIdx + 1) : raw).trim().replace(/\.$/, '');
    const parts = body.split(',').map((s) => s.trim()).filter(Boolean);
    const items: ParsedKeyValue[] = [];

    for (const part of parts) {
      const match = /^([A-Za-z0-9\s_-]+)=(.+)$/.exec(part);
      if (match) {
        items.push({
          key: match[1].trim(),
          value: match[2].trim().replace(/^'|'$/g, '')
        });
      }
    }

    return items.length >= 2 ? { prefix, items } : { prefix: '', items: [] };
  });

  readonly narrative = computed<{ codeBadge: string | null; text: string }>(() => {
    const raw = this.details() || '';
    const codeMatch = /\[([A-Z0-9-]+)\]/.exec(raw);
    if (!codeMatch) {
      return { codeBadge: null, text: raw };
    }
    const cleaned = raw.replace(codeMatch[0], '').replace(/\s{2,}/g, ' ').trim();
    return { codeBadge: codeMatch[1], text: cleaned };
  });
}
