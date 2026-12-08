import { TestBed } from '@angular/core/testing';
import { ContextService } from './context.service';

describe('ContextService', () => {
  let service: ContextService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ContextService);
  });

  it('should initialize with foco context', () => {
    expect(service).toBeTruthy();
    expect(service.context).toBe('foco');
    expect(service.contextSignal$()).toBe('foco');
    expect(service.isFoco()).toBeTrue();
    expect(service.isDescansoCurto()).toBeFalse();
    expect(service.isDescansoLongo()).toBeFalse();
    expect(service.isFocoActive()).toBeTrue();
    expect(service.isDescansoCurtoActive()).toBeFalse();
    expect(service.isDescansoLongoActive()).toBeFalse();
  });

  it('should update context to descanso-curto and descanso-longo', () => {
    service.updateContext('descanso-curto');
    expect(service.context).toBe('descanso-curto');
    expect(service.isDescansoCurto()).toBeTrue();
    expect(service.isDescansoCurtoActive()).toBeTrue();
    expect(service.isFocoActive()).toBeFalse();

    service.updateContext('descanso-longo');
    expect(service.context).toBe('descanso-longo');
    expect(service.isDescansoLongo()).toBeTrue();
    expect(service.isDescansoLongoActive()).toBeTrue();
  });
});
