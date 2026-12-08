import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ContextService, ContextType } from '../../services/context.service';
import { BannerComponent } from './banner.component';

describe('BannerComponent', () => {
  let component: BannerComponent;
  let fixture: ComponentFixture<BannerComponent>;
  let contextService: ContextService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BannerComponent],
    }).compileComponents();

    contextService = TestBed.inject(ContextService);
    fixture = TestBed.createComponent(BannerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render foco context by default and update for all contexts', () => {
    expect(component).toBeTruthy();
    expect(component.title).toBe('Otimize sua produtividade,');
    expect(component.src).toBe('./assets/images/foco.png');
    expect(document.documentElement.getAttribute('data-contexto')).toBe('foco');

    contextService.updateContext('descanso-curto');
    fixture.detectChanges();
    expect(component.title).toBe('Que tal dar uma respirada?');
    expect(component.src).toBe('./assets/images/descanso-curto.png');
    expect(document.documentElement.getAttribute('data-contexto')).toBe(
      'descanso-curto',
    );

    contextService.updateContext('descanso-longo');
    fixture.detectChanges();
    expect(component.title).toBe('Hora de voltar à superfície.');
    expect(component.src).toBe('./assets/images/descanso-longo.png');
    expect(document.documentElement.getAttribute('data-contexto')).toBe(
      'descanso-longo',
    );

    contextService.updateContext('unknown' as ContextType);
    fixture.detectChanges();
    expect(document.documentElement.getAttribute('data-contexto')).toBe('foco');
  });
});
