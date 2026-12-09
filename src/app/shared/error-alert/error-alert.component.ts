import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ParsedApiError } from '../../core/models/api.models';

@Component({
  selector: 'app-error-alert',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (error(); as err) {
      <div class="alert alert-dark-danger d-flex align-items-start gap-3 p-3 mb-4" role="alert">
        <i class="bi bi-exclamation-octagon-fill fs-5 text-danger mt-1"></i>
        <div class="flex-grow-1">
          <div class="fw-semibold text-white">{{ err.title }}</div>
          <div class="small mt-1">{{ err.detail }}</div>
          @if (err.fieldErrors.length > 0) {
            <ul class="mb-0 mt-2 small ps-3">
              @for (item of err.fieldErrors; track item) {
                <li>{{ item }}</li>
              }
            </ul>
          }
        </div>
      </div>
    }
  `
})
export class ErrorAlertComponent {
  readonly error = input<ParsedApiError | null>(null);
}
