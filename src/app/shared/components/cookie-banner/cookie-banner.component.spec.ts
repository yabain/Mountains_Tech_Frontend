import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ConsentService } from '../../../core/services/consent.service';
import { CookieBannerComponent } from './cookie-banner.component';

describe('CookieBannerComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [CookieBannerComponent],
      providers: [provideRouter([])]
    }).compileComponents();
  });

  afterEach(() => localStorage.clear());

  it('is displayed until a choice is made', () => {
    const fixture = TestBed.createComponent(CookieBannerComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.cookie-banner')).not.toBeNull();
  });

  it('hides after acceptance and records consent', () => {
    const fixture = TestBed.createComponent(CookieBannerComponent);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.cookie-banner__accept')?.click();
    fixture.detectChanges();

    expect(localStorage.getItem(ConsentService.STORAGE_KEY)).toBe('accepted');
    expect(fixture.nativeElement.querySelector('.cookie-banner')).toBeNull();
  });

  it('hides after refusal and records refusal', () => {
    const fixture = TestBed.createComponent(CookieBannerComponent);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.cookie-banner__refuse')?.click();
    fixture.detectChanges();

    expect(localStorage.getItem(ConsentService.STORAGE_KEY)).toBe('refused');
    expect(fixture.nativeElement.querySelector('.cookie-banner')).toBeNull();
  });
});
