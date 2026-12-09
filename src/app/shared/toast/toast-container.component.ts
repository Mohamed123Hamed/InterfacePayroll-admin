import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-stack no-print" role="status" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="app-toast"
          [class.toast-success]="toast.variant === 'success'"
          [class.toast-info]="toast.variant === 'info'"
          [class.toast-danger]="toast.variant === 'danger'"
        >
          <i
            class="bi fs-5 flex-shrink-0"
            [class.bi-check-circle-fill]="toast.variant === 'success'"
            [class.bi-info-circle-fill]="toast.variant === 'info'"
            [class.bi-exclamation-octagon-fill]="toast.variant === 'danger'"
          ></i>
          <div class="flex-grow-1 small fw-medium">{{ toast.text }}</div>
          <button
            type="button"
            class="btn-close btn-close-white flex-shrink-0"
            style="font-size: 0.65rem;"
            aria-label="Close"
            (click)="toastService.dismiss(toast.id)"
          ></button>
        </div>
      }
    </div>
  `
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
