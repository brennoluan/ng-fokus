import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { SwPush } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { AudioService } from '../../services/audio.service';
import { ContextService } from '../../services/context.service';
import { NotificationService } from '../../services/notifications.service';
import { TimerControlComponent } from './timer-control.component';

describe('TimerControlComponent', () => {
  let component: TimerControlComponent;
  let fixture: ComponentFixture<TimerControlComponent>;
  let messages$: Subject<any>;
  let swPushMock: { isEnabled: boolean; messages: Subject<any> };
  let notificationMock: {
    requestPermission: jasmine.Spy;
    showNotification: jasmine.Spy;
  };
  let audioMock: { play: jasmine.Spy; stop: jasmine.Spy };
  let contextService: ContextService;

  beforeEach(async () => {
    messages$ = new Subject<any>();
    swPushMock = { isEnabled: true, messages: messages$ };
    notificationMock = {
      requestPermission: jasmine
        .createSpy('requestPermission')
        .and.resolveTo('granted'),
      showNotification: jasmine.createSpy('showNotification'),
    };
    audioMock = {
      play: jasmine.createSpy('play'),
      stop: jasmine.createSpy('stop'),
    };

    await TestBed.configureTestingModule({
      imports: [TimerControlComponent],
      providers: [
        { provide: SwPush, useValue: swPushMock },
        { provide: NotificationService, useValue: notificationMock },
        { provide: AudioService, useValue: audioMock },
      ],
    }).compileComponents();

    contextService = TestBed.inject(ContextService);
    fixture = TestBed.createComponent(TimerControlComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and subscribe to swPush messages when enabled', () => {
    expect(component).toBeTruthy();

    messages$.next({ title: 'Push Title', body: 'Push Body' });
    expect(notificationMock.showNotification).toHaveBeenCalledWith('Push Title', {
      body: 'Push Body',
    });

    messages$.next({ body: 'Fallback Title Body' });
    expect(notificationMock.showNotification).toHaveBeenCalledWith('Notificação', {
      body: 'Fallback Title Body',
    });
  });

  it('should skip swPush subscription when swPush is disabled', () => {
    fixture.destroy();
    swPushMock.isEnabled = false;
    const disabledFixture = TestBed.createComponent(TimerControlComponent);
    disabledFixture.detectChanges();

    messages$.next({ title: 'Ignored', body: 'Ignored' });
    expect(notificationMock.showNotification).not.toHaveBeenCalledWith('Ignored', {
      body: 'Ignored',
    });
    disabledFixture.destroy();
  });

  it('should update timer seconds when context changes', () => {
    expect(component.timerInSeconds).toBe(30);

    component.onChangeContext('descanso-curto');
    fixture.detectChanges();
    expect(component.timerInSeconds).toBe(5);

    component.onChangeContext('descanso-longo');
    fixture.detectChanges();
    expect(component.timerInSeconds).toBe(15);
  });

  it('should toggle environment music', () => {
    component.hasPlaySong = true;
    component.onToggleMusicClick();
    expect(audioMock.play).toHaveBeenCalledWith('environment');

    component.hasPlaySong = false;
    component.onToggleMusicClick();
    expect(audioMock.stop).toHaveBeenCalledWith('environment');
  });

  it('should start, countdown, pause, and finish foco timer with notification', fakeAsync(() => {
    component.timerInSeconds = 1;
    component.onStartClick();
    expect(component.isTimerStarted).toBeTrue();
    expect(audioMock.play).toHaveBeenCalledWith('play');

    tick(1000);
    expect(component.timerInSeconds).toBe(0);

    tick(1000);
    expect(audioMock.play).toHaveBeenCalledWith('beep');
    expect(component.isTimerStarted).toBeFalse();
    expect(notificationMock.showNotification).toHaveBeenCalledWith('Notificação', {
      body: 'Tempo de foco finalizado!',
    });

    component.onStartClick();
    component.onPauseClick();
    expect(component.isTimerStarted).toBeFalse();
    expect(audioMock.play).toHaveBeenCalledWith('pause');
  }));

  it('should send descanso notification and handle permission error', fakeAsync(() => {
    contextService.updateContext('descanso-curto');
    fixture.detectChanges();

    component.timerInSeconds = 0;
    component.onStartClick();
    tick(1000);
    expect(notificationMock.showNotification).toHaveBeenCalledWith('Notificação', {
      body: 'Tempo de descanso finalizado!',
    });

    const errorSpy = spyOn(console, 'error');
    const err = new Error('denied');
    notificationMock.requestPermission.and.rejectWith(err);
    component.timerInSeconds = 0;
    component.onStartClick();
    tick(1000);
    expect(errorSpy).toHaveBeenCalledWith('Error request notification ', err);
  }));
});
