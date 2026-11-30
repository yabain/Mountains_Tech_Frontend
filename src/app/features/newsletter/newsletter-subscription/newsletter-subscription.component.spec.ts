import { TestBed } from '@angular/core/testing';
import { throwError } from 'rxjs';
import { ApiService } from '../../../core/http/api.service';
import { NewsletterSubscriptionComponent } from './newsletter-subscription.component';

describe('NewsletterSubscriptionComponent', () => {
  it('shows the API error instead of a success state when subscription fails', () => {
    const api = {
      post: jasmine.createSpy().and.returnValue(throwError(() => ({
        error: { message: 'Service indisponible' }
      })))
    };
    TestBed.configureTestingModule({
      imports: [NewsletterSubscriptionComponent],
      providers: [{ provide: ApiService, useValue: api }]
    });

    const fixture = TestBed.createComponent(NewsletterSubscriptionComponent);
    const component = fixture.componentInstance;
    component.form.email = 'person@example.com';
    component.form.consent = true;

    component.subscribe();

    expect(component.submitted()).toBeFalse();
    expect(component.error()).toBe('Service indisponible');
  });
});
