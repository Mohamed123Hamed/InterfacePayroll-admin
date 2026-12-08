import { Component, input } from '@angular/core';
import { ParsedApiError } from '../../core/models/api.models';

@Component({
  selector: 'app-error-alert',
  standalone: true,
  template: `
    @if (error(); as err) {
      <div class="alert alert-danger border-0 shadow-sm d-flex align-items-start gap-2" role="alert">
        <i class="bi bi-exclamation-triangle-fill fs-5 mt-1"></i>
        <div class="flex-grow-1">
          <div class="fw-semibold">{{ err.title }}</div>
          <div class="small">{{ err.detail }}</div>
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
