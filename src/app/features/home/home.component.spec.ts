import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { API_ROUTES } from '../../core/constants/api-routes';
import { ApiService } from '../../core/http/api.service';
import { Partner } from '../../core/models/partner.interface';
import { SiteData } from '../../core/models/site.model';
import { SiteDataService } from '../../core/services/site-data.service';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  it('loads partners from the public API and uses their logos in the membership section', () => {
    const partner: Partner = {
      id: 'partner-1',
      name: 'Mountains Partner',
      logoUrl: '/uploads/partner-logo.png'
    };
    const api = {
      get: jasmine.createSpy('get').and.callFake((endpoint: string) => endpoint === API_ROUTES.public.events
        ? of({ success: true, data: { items: [] } })
        : of({ success: true, data: { items: [partner] } })),
      post: jasmine.createSpy('post')
    };
    const siteDataService = {
      getSiteData: () => of({} as SiteData)
    };

    TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        { provide: ApiService, useValue: api },
        { provide: SiteDataService, useValue: siteDataService }
      ]
    });

    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;
    component.ngOnInit();

    expect(api.get).toHaveBeenCalledWith(API_ROUTES.public.partners);
    expect(component.partners).toEqual([partner]);
    expect(component.partnerLogoColumns.flat()).toEqual([partner]);

    fixture.destroy();
  });
});
