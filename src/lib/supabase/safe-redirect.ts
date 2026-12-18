import { appRoutes } from '@/lib/routes';

export function getSafeRedirectPath(
  requestedPath: string | null,
  currentOrigin: string,
): string {
  if (!requestedPath) return appRoutes.today;

  try {
    const destination = new URL(requestedPath, currentOrigin);
    if (destination.origin !== currentOrigin) return appRoutes.today;
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return appRoutes.today;
  }
}
