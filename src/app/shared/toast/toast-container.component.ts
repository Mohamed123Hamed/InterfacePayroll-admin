import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="position-fixed top-0 end-0 p-3 d-flex flex-column gap-2 no-print" style="z-index: 1090; max-width: 360px;">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="d-flex align-items-center gap-2 px-3 py-2 rounded-3 shadow-lg"
          style="background: #1d212a; border: 1px solid #353b48; color: #f8fafc; font-size: 0.87rem;"
        >
          <i
            class="bi fs-6"
            [class.bi-check-circle-fill]="toast.variant === 'success'"
            [class.text-success]="toast.variant === 'success'"
            [class.bi-info-circle-fill]="toast.variant === 'info'"
            [class.text-info]="toast.variant === 'info'"
            [class.bi-exclamation-circle-fill]="toast.variant === 'danger'"
            [class.text-danger]="toast.variant === 'danger'"
          ></i>
          <span class="flex-grow-1">{{ toast.text }}</span>
          <button
            type="button"
            class="btn-close btn-close-white ms-2"
            style="font-size: 0.65rem;"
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
