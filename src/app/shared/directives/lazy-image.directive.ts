import { Directive, HostBinding, HostListener, Input } from '@angular/core';

const FALLBACK_COLOR = '#e5f3fb';

@Directive({
  selector: 'img[appLazyImage]',
  standalone: true
})
export class LazyImageDirective {
  @HostBinding('attr.loading') readonly loading = 'lazy';
  @HostBinding('attr.decoding') readonly decoding = 'async';
  @HostBinding('attr.data-image-state') state: 'loading' | 'loaded' | 'error' = 'loading';

  private color = FALLBACK_COLOR;

  @Input()
  set dominantColor(value: string | null | undefined) {
    this.color = typeof value === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value.trim())
      ? value.trim()
      : FALLBACK_COLOR;
  }

  @HostBinding('style.background-color')
  get backgroundColor(): string {
    return this.color;
  }

  @HostListener('load')
  onLoad(): void {
    this.state = 'loaded';
  }

  @HostListener('error')
  onError(): void {
    this.state = 'error';
  }
}
