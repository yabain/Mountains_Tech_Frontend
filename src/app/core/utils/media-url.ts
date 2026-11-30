import { environment } from '../../../environments/environment';

const MEDIA_URL_KEYS = ['url', 'imageUrl', 'coverUrl', 'mediaUrl', 'fileUrl', 'path', 'src'];
const MEDIA_NESTED_KEYS = ['data', 'file', 'media', 'asset', 'image', 'upload', 'uploadedFile'];

export function resolveMediaUrl(value: string | null | undefined): string {
  const path = value?.trim() ?? '';
  if (!path) {
    return '';
  }
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  return new URL(path.startsWith('/') ? path : `/${path}`, environment.apiUrl).toString();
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
  }

  return null;
}
