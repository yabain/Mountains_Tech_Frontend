import { extractUploadedMediaUrl, resolveMediaUrl } from './media-url';
import { environment } from '../../../environments/environment';

describe('resolveMediaUrl', () => {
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
