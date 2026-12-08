import { extractUploadedMediaUrl, resolveMediaUrl } from './media-url';
import { environment } from '../../../environments/environment';

describe('resolveMediaUrl', () => {
  const originalCdn = environment.mediaBaseUrl;

  afterEach(() => {
    environment.mediaBaseUrl = originalCdn;
  });

  it('keeps uploaded media on the frontend origin', () => {
    expect(resolveMediaUrl('/uploads/cover.webp')).toBe('/uploads/cover.webp');
    expect(resolveMediaUrl(`${new URL(environment.apiUrl).origin}/uploads/cover.webp`))
      .toBe('/uploads/cover.webp');
  });

  it('keeps protocol-relative API media on the frontend origin', () => {
    const apiHost = new URL(environment.apiUrl).host;
    expect(resolveMediaUrl(`//${apiHost}/uploads/cover.webp`))
      .toBe('/uploads/cover.webp');
  });

  it('preserves absolute URLs hosted outside the API origin', () => {
    expect(resolveMediaUrl('https://cdn.example.com/cover.webp'))
      .toBe('https://cdn.example.com/cover.webp');
  });

  it('prefixes uploaded media with the configured CDN', () => {
    environment.mediaBaseUrl = 'https://cdn.mountainstech.cm/';

    expect(resolveMediaUrl('/uploads/cover.webp'))
      .toBe('https://cdn.mountainstech.cm/uploads/cover.webp');
    expect(resolveMediaUrl(`${new URL(environment.apiUrl).origin}/uploads/cover.webp`))
      .toBe('https://cdn.mountainstech.cm/uploads/cover.webp');
  });

  it('does not send local application assets to the CDN', () => {
    environment.mediaBaseUrl = 'https://cdn.mountainstech.cm';

    expect(resolveMediaUrl('/logoMountainsTech/logo.png'))
      .toBe('/logoMountainsTech/logo.png');
  });
});

describe('extractUploadedMediaUrl', () => {
  it('extracts media URLs nested inside the upload response', () => {
    expect(extractUploadedMediaUrl({ data: { file: { url: '/uploads/cover.webp' } } }))
      .toBe('/uploads/cover.webp');
  });

  it('returns null when the response contains no media URL', () => {
    expect(extractUploadedMediaUrl({ data: { id: 'media-id' } })).toBeNull();
  });
});
