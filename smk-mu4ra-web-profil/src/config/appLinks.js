export function isStandaloneSiaMode() {
  return false;
}

export function sanitizeExternalPortalUrl(rawUrl) {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return '';
  }
}

export function getPublicPortalHref(fallbackPath = '/') {
  const externalUrl = sanitizeExternalPortalUrl(import.meta.env?.VITE_PUBLIC_PORTAL_URL);
  if (externalUrl) {
    return { isExternal: true, href: externalUrl, hasLink: true };
  }
  return {
    isExternal: false,
    href: fallbackPath === '/?view=public' ? '/' : fallbackPath,
    hasLink: true,
  };
}
