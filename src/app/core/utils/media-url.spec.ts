import { extractUploadedMediaUrl } from './media-url';

describe('extractUploadedMediaUrl', () => {
  it('extracts media URLs nested inside the upload response', () => {
    expect(extractUploadedMediaUrl({ data: { file: { url: '/uploads/cover.webp' } } }))
      .toBe('/uploads/cover.webp');
  });

  it('returns null when the response contains no media URL', () => {
    expect(extractUploadedMediaUrl({ data: { id: 'media-id' } })).toBeNull();
  });
});
