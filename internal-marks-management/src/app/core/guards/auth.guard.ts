import { CanActivateFn } from '@angular/router';

/**
 * Route guard scaffold prepared for future JWT authentication.
 * Currently allows access because the Spring Boot backend has no login/auth endpoints.
 */
export const authGuard: CanActivateFn = () => {
  return true;
};
