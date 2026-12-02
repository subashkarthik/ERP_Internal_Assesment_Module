import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, finalize, throwError } from 'rxjs';
import { LoadingService } from '../services/loading.service';
import { NotificationService } from '../services/notification.service';

export function extractApiErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'Unable to reach Spring Boot backend at http://localhost:8080. Please verify the server is running.';
    }
    if (err.error && typeof err.error === 'object' && 'message' in err.error && err.error.message) {
      return String(err.error.message);
    }
    if (typeof err.error === 'string' && err.error.trim().length > 0) {
      return err.error;
    }
    switch (err.status) {
      case 400:
        return 'Validation failed. Please check the submitted fields.';
      case 401:
        return 'Authentication required. Please sign in.';
      case 403:
        return 'You do not have permission to perform this action.';
      case 404:
        return 'Requested resource was not found.';
      case 409:
        return 'Duplicate record conflict detected.';
      case 500:
        return 'Internal server error occurred in backend.';
      default:
        return err.message || `Unexpected HTTP error (${err.status}).`;
    }
  }
  return 'An unexpected error occurred.';
}

export const httpErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const loadingService = inject(LoadingService);
  const notificationService = inject(NotificationService);
  const suppressGlobalToast = req.headers.has('X-Suppress-Error-Toast');

  loadingService.start();
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (!suppressGlobalToast) {
        const message = extractApiErrorMessage(error);
        const title =
          error.status === 409
            ? 'Conflict'
            : error.status === 404
              ? 'Not Found'
              : error.status === 400
                ? 'Validation Error'
                : error.status === 0
                  ? 'Connection Error'
                  : `Error ${error.status}`;
        notificationService.error(message, title);
      }
      return throwError(() => error);
    }),
    finalize(() => loadingService.stop())
  );
};
