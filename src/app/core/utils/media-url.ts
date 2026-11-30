import { environment } from '../../../environments/environment';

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
