import { HttpErrorResponse } from '@angular/common/http';
import { ParsedApiError, ProblemDetails } from '../models/api.models';

export function parseApiError(error: unknown): ParsedApiError {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return {
        title: 'Connection Error',
        detail: 'Unable to reach the API server. Make sure the backend is running on http://localhost:5000.',
        fieldErrors: [],
        status: 0
      };
    }

    const problem = error.error as ProblemDetails | null;
    if (problem && typeof problem === 'object') {
      const fieldErrors: string[] = [];
      if (problem.errors && typeof problem.errors === 'object') {
        for (const [field, messages] of Object.entries(problem.errors)) {
          for (const msg of messages) {
            fieldErrors.push(`${field}: ${msg}`);
          }
        }
      }

      return {
        title: problem.title || `Request failed (${error.status})`,
        detail: problem.detail || 'An error occurred while processing your request.',
        fieldErrors,
        status: error.status
      };
    }

    return {
      title: `HTTP ${error.status}`,
      detail: error.message || 'An unexpected server error occurred.',
      fieldErrors: [],
      status: error.status
    };
  }

  return {
    title: 'Unexpected Error',
    detail: 'Something went wrong. Please try again.',
    fieldErrors: []
  };
}
