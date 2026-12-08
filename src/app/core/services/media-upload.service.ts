import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../http/api.service';

@Injectable({ providedIn: 'root' })
export class MediaUploadService {
  private readonly api = inject(ApiService);

  upload(
    endpoint: string,
    file: File,
    fileName: string,
    fields: Readonly<Record<string, string>> = {}
  ): Observable<unknown> {
    const formData = new FormData();
    formData.append('file', file, fileName);
    for (const [name, value] of Object.entries(fields)) {
      formData.append(name, value);
    }

    return this.api.post<unknown>(endpoint, formData);
  }
}
