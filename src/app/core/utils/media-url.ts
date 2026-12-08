import { environment } from '../../../environments/environment';

// Clés directes où l'URL peut se trouver dans la réponse backend
const MEDIA_URL_KEYS = [
  'url', 'imageUrl', 'coverUrl', 'mediaUrl', 'fileUrl',
  'path', 'src', 'location', 'link', 'uri', 'href',
  'filename', 'fileName', 'file_url', 'image_url',
  'publicUrl', 'public_url', 'downloadUrl', 'download_url',
  'secure_url', 'original_url', 'name'
];
// Clés d'objets imbriqués à explorer
const MEDIA_NESTED_KEYS = [
  'data', 'file', 'media', 'asset', 'image',
  'upload', 'uploadedFile', 'result', 'payload', 'response'
];

export function resolveMediaUrl(value: string | null | undefined): string {
  const path = value?.trim() ?? '';
  if (!path) {
    return '';
  }
  const cdnBase = environment.mediaBaseUrl?.replace(/\/+$/, '') ?? '';
  if (/^https?:\/\//i.test(path)) {
    const url = new URL(path);
    const apiOrigin = new URL(environment.apiUrl).origin;
    if (url.origin === apiOrigin) {
      const relative = `${url.pathname}${url.search}${url.hash}`;
      return cdnBase ? `${cdnBase}${relative}` : relative;
    }
    return path;
  }
  if (path.startsWith('//')) {
    const url = new URL(path, environment.apiUrl);
    const apiOrigin = new URL(environment.apiUrl).origin;
    if (url.origin === apiOrigin) {
      const relative = `${url.pathname}${url.search}${url.hash}`;
      return cdnBase ? `${cdnBase}${relative}` : relative;
    }
    return url.toString();
  }
  const relative = path.startsWith('/') ? path : `/${path}`;
  // Les médias uploadés passent par le CDN si configuré ; les assets locaux restent servis par l'app.
  if (cdnBase && /^\/(uploads|media)\//i.test(relative)) {
    return `${cdnBase}${relative}`;
  }
  return relative;
}

export function extractUploadedMediaUrl(response: unknown): string | null {
  const pending: unknown[] = [response];
  const visited = new Set<object>();

  while (pending.length > 0 && visited.size < 30) {
    const value = pending.shift();
    if (Array.isArray(value)) {
      pending.push(...value);
      continue;
    }
    if (typeof value !== 'object' || value === null || visited.has(value)) {
      continue;
    }
    visited.add(value);
    const record = value as Record<string, unknown>;

    for (const key of MEDIA_URL_KEYS) {
      const url = record[key];
      if (typeof url === 'string' && url.trim()) {
        return url.trim();
      }
    }
    for (const key of MEDIA_NESTED_KEYS) {
      if (record[key] !== undefined) {
        pending.push(record[key]);
      }
    }

    // Fallback : cherche n'importe quelle valeur string ressemblant à une URL ou un chemin d'image
    for (const val of Object.values(record)) {
      if (typeof val !== 'string' || !val.trim()) continue;
      const v = val.trim();
      if (/^https?:\/\//i.test(v) || /\.(jpg|jpeg|png|gif|webp|svg|pdf)(\?|$)/i.test(v) || v.startsWith('/uploads/') || v.startsWith('/media/')) {
        return v;
      }
    }
  }

  return null;
}
