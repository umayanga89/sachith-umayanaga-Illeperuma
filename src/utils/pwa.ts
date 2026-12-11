export type MobilePlatform = 'ios' | 'android' | 'desktop';

/**
 * Classifies user agent string into ios, android, or desktop.
 */
export function detectMobilePlatform(userAgent: string): MobilePlatform {
  const ua = userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) {
    return 'ios';
  }
  if (/android/.test(ua)) {
    return 'android';
  }
  return 'desktop';
}

/**
 * Checks whether the current browser session is running as an installed standalone PWA.
 */
export function isRunningStandalone(
  matchMediaStandalone: boolean,
  navigatorStandalone?: boolean,
): boolean {
  return Boolean(matchMediaStandalone || navigatorStandalone === true);
}
