import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';

/**
 * Generic validation message renderer for any Reactive Form control.
 */
@Component({
  selector: 'app-field-error',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (shouldShow()) {
      <div class="invalid-feedback d-block">{{ message() }}</div>
    }
  `
})
export class FieldErrorComponent {
  readonly control = input.required<AbstractControl | null>();
  readonly label = input<string>('This field');

  shouldShow(): boolean {
    const c = this.control();
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  message(): string {
    const errors = this.control()?.errors;
    if (!errors) return '';
    const field = this.label();

    if (errors['required']) return `${field} is required.`;
    if (errors['email']) return `Please enter a valid email address.`;
    if (errors['maxlength']) return `${field} cannot exceed ${errors['maxlength'].requiredLength} characters.`;
    if (errors['minlength']) return `${field} must be at least ${errors['minlength'].requiredLength} characters.`;
    if (errors['min']) return `${field} must be at least ${errors['min'].min}.`;
    if (errors['max']) return `${field} cannot exceed ${errors['max'].max}.`;
    if (errors['futureDate']) return `${field} cannot be in the future.`;

    return `${field} is invalid.`;
  }
}
