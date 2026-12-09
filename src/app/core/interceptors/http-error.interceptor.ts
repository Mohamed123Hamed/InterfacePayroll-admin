import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { parseApiError } from '../services/api-error.util';
import { ToastService } from '../services/toast.service';

/**
 * Global HTTP error interceptor that translates RFC 7807 Problem Details
 * and network failures into consistent user-facing toast notifications.
 */
export const httpErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        // 401 on non-login endpoints is handled by authInterceptor redirect
        const isSilentSessionExpiry = error.status === 401 && !req.url.includes('/auth/login');
        if (!isSilentSessionExpiry) {
          const parsed = parseApiError(error);
          const summary = parsed.fieldErrors.length > 0
            ? `${parsed.title}: ${parsed.fieldErrors[0]}`
            : parsed.detail || parsed.title;
          toast.show(summary, 'danger');
        }
      }
      return throwError(() => error);
    })
  );
};
