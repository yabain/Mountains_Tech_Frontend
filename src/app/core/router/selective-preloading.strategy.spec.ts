import { Route } from '@angular/router';
import { of } from 'rxjs';
import { SelectivePreloadingStrategy } from './selective-preloading.strategy';

describe('SelectivePreloadingStrategy', () => {
  const strategy = new SelectivePreloadingStrategy();

  it('loads routes marked with data.preload = true', () => {
    const load = jasmine.createSpy('load').and.returnValue(of('module'));
    let result: unknown;

    strategy.preload({ data: { preload: true } } as Route, load).subscribe((value) => (result = value));

    expect(load).toHaveBeenCalled();
    expect(result).toBe('module');
  });

  it('skips routes without the preload flag', () => {
    const load = jasmine.createSpy('load').and.returnValue(of('module'));
    let result: unknown = 'initial';

    strategy.preload({} as Route, load).subscribe((value) => (result = value));

    expect(load).not.toHaveBeenCalled();
    expect(result).toBeNull();
  });
});
