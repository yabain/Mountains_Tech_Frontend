import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';

import { ApiService } from '../../../core/http/api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { EventListComponent } from './event-list.component';

describe('EventListComponent', () => {
  it('shows API validation errors through the global notification service', async () => {
    const api = jasmine.createSpyObj<ApiService>('ApiService', ['get']);
    const notification = jasmine.createSpyObj<NotificationService>('NotificationService', ['error']);
    api.get.and.returnValue(throwError(() => ({
      error: { message: ['Événement indisponible', 'Réessayez plus tard'] }
    })));

    await TestBed.configureTestingModule({
      imports: [EventListComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: api },
        { provide: NotificationService, useValue: notification }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(EventListComponent);
    fixture.detectChanges();

    expect(notification.error).toHaveBeenCalledWith('Événement indisponible · Réessayez plus tard');
    expect(fixture.nativeElement.querySelector('.state-message--error')).toBeNull();
  });
});
