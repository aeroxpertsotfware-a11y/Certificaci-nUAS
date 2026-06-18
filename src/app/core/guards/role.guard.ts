import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
  const platformId = inject(PLATFORM_ID);
  const authService = inject(AuthService);
  const router = inject(Router);
  const requiredRoles = (route.data['roles'] as string[] | undefined) ?? [];

  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  const user = authService.getStoredUser();

  if (!user) {
    return router.createUrlTree(['/']);
  }

  if (requiredRoles.length > 0 && !requiredRoles.includes(user.rol)) {
    const fallbackRoute = authService.getHomeRouteForRole(user.rol);

    if (!fallbackRoute || fallbackRoute === state.url) {
      authService.clearSession();
      return router.createUrlTree(['/']);
    }

    return router.createUrlTree([fallbackRoute]);
  }

  return true;
};
