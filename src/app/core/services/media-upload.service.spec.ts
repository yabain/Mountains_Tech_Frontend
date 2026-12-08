import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ApiService } from '../http/api.service';
import { MediaUploadService } from './media-upload.service';

describe('MediaUploadService', () => {
  it('sends binary content as a multipart file field with a filename', () => {
    const api = jasmine.createSpyObj<ApiService>('ApiService', ['post']);
    api.post.and.returnValue(of({ success: true }));
    TestBed.configureTestingModule({
      providers: [
        MediaUploadService,
        { provide: ApiService, useValue: api }
      ]
    });

    const file = new File([new Uint8Array([1, 2, 3])], 'cover.png', { type: 'image/png' });
    const service = TestBed.inject(MediaUploadService);
    service.upload('/admin/media/upload', file, file.name, { alt: 'Couverture' }).subscribe();

    const [endpoint, body] = api.post.calls.mostRecent().args;
    expect(endpoint).toBe('/admin/media/upload');
    expect(api.post.calls.mostRecent().args.length).toBe(2);
    if (!(body instanceof FormData)) throw new Error('Upload did not use multipart form data.');

    const uploadedFile = body.get('file');
    if (!(uploadedFile instanceof File)) throw new Error('Upload did not append a file field.');

    expect(uploadedFile.name).toBe('cover.png');
    expect(uploadedFile.type).toBe('image/png');
    expect(uploadedFile.size).toBe(3);
    expect(body.get('alt')).toBe('Couverture');
  });
});
