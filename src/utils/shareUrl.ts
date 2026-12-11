export interface ResolvedShareTarget {
  shareUrl: string;
  isDevPreview: boolean;
}

/**
 * Resolves the public share URL for the current origin.
 * In AI Studio preview (`ais-dev-*`), converts the private dev preview host
 * to the corresponding public Shared App host (`ais-pre-*`) so friends can open it.
 */
export function resolvePublicShareUrl(origin: string): ResolvedShareTarget {
  try {
    const parsed = new URL(origin);
    if (parsed.hostname.startsWith('ais-dev-')) {
      const publicHost = parsed.hostname.replace(/^ais-dev-/, 'ais-pre-');
      const portSuffix = parsed.port ? `:${parsed.port}` : '';
      return {
        shareUrl: `${parsed.protocol}//${publicHost}${portSuffix}/`,
        isDevPreview: true,
      };
    }
    return {
      shareUrl: `${parsed.origin}/`,
      isDevPreview: false,
    };
  } catch {
    return {
      shareUrl: '/',
      isDevPreview: false,
    };
  }
}
