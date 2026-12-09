import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="modal-backdrop fade show"></div>
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content dark-modal-content shadow-lg">
            <div class="modal-header border-bottom" style="border-color: var(--border-subtle) !important;">
              <h5 class="modal-title fw-bold text-white">
                <i class="bi bi-exclamation-triangle-fill text-danger me-2"></i>{{ title() }}
              </h5>
              <button type="button" class="btn-close btn-close-white" [disabled]="busy()" (click)="cancelled.emit()"></button>
            </div>
            <div class="modal-body" style="color: var(--text-secondary);">
              {{ message() }}
            </div>
            <div class="modal-footer border-top" style="border-color: var(--border-subtle) !important;">
              <button type="button" class="btn btn-dark-ghost" [disabled]="busy()" (click)="cancelled.emit()">Cancel</button>
              <button type="button" class="btn btn-danger" [disabled]="busy()" (click)="confirmed.emit()">
                @if (busy()) {
                  <span class="spinner-border spinner-border-sm me-1"></span>
                }
                {{ confirmLabel() }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `
})
export class ConfirmDialogComponent {
  readonly open = input<boolean>(false);
  readonly title = input<string>('Confirm Action');
  readonly message = input<string>('Are you sure you want to proceed?');
  readonly confirmLabel = input<string>('Delete');
  readonly busy = input<boolean>(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}
