import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Ready for future Spring Security JWT integration.
 * Reads token from localStorage ('es_erp_token') if present without blocking current open endpoints.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token =
    typeof localStorage !== 'undefined' ? localStorage.getItem('es_erp_token') : null;

  if (!token) {
    return next(req);
  }

  const cloned = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });
  return next(cloned);
};
