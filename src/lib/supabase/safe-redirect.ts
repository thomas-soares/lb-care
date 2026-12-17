export function getSafeRedirectPath(
  requestedPath: string | null,
  currentOrigin: string,
): string {
  if (!requestedPath) return '/hoje';

  try {
    const destination = new URL(requestedPath, currentOrigin);
    if (destination.origin !== currentOrigin) return '/hoje';
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return '/hoje';
  }
}
