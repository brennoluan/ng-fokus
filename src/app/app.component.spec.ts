import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { CacheInspectorService } from './shared/services/cache-inspector.service';
import { ConnectivityService } from './shared/services/connectivity.service';
import { NotificationService } from './shared/services/notifications.service';
import { UpdateService } from './shared/services/update.service';

describe('AppComponent', () => {
  let isOnlineSignal = signal(true);
  let updateServiceMock: { checkForUpdate: jasmine.Spy };
  let notificationServiceMock: { showNotification: jasmine.Spy };
  let cacheInspectorMock: { checkAssetsCache: jasmine.Spy };

  beforeEach(async () => {
    isOnlineSignal = signal(true);
    updateServiceMock = {
      checkForUpdate: jasmine.createSpy('checkForUpdate').and.resolveTo(false),
    };
    notificationServiceMock = {
      showNotification: jasmine.createSpy('showNotification'),
    };
    cacheInspectorMock = {
      checkAssetsCache: jasmine
        .createSpy('checkAssetsCache')
        .and.resolveTo(undefined),
    };

    await TestBed.configureTestingModule({
      declarations: [AppComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        { provide: UpdateService, useValue: updateServiceMock },
        { provide: NotificationService, useValue: notificationServiceMock },
        {
          provide: ConnectivityService,
          useValue: { isOnline: isOnlineSignal.asReadonly() },
        },
        { provide: CacheInspectorService, useValue: cacheInspectorMock },
      ],
    }).compileComponents();
  });

  it('should create the app and notify online/offline transitions', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance).toBeTruthy();
    expect(notificationServiceMock.showNotification).toHaveBeenCalledWith(
      'Notificacao',
      { body: 'Voce esta online :)' },
    );

    isOnlineSignal.set(false);
    fixture.detectChanges();
    expect(notificationServiceMock.showNotification).toHaveBeenCalledWith(
      'Notificacao',
      { body: 'Voce esta offline :(' },
    );
  });

  it('should check for updates and inspect cache on ngOnInit', async () => {
    const logSpy = spyOn(console, 'log');
    updateServiceMock.checkForUpdate.and.resolveTo(true);

    const fixture = TestBed.createComponent(AppComponent);
    await fixture.componentInstance.ngOnInit();

    expect(updateServiceMock.checkForUpdate).toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledWith('Update searched and found');
    expect(cacheInspectorMock.checkAssetsCache).toHaveBeenCalled();
  });

  it('should not log update found when checkForUpdate returns false', async () => {
    const logSpy = spyOn(console, 'log');
    updateServiceMock.checkForUpdate.and.resolveTo(false);

    const fixture = TestBed.createComponent(AppComponent);
    await fixture.componentInstance.ngOnInit();

    expect(logSpy).not.toHaveBeenCalledWith('Update searched and found');
    expect(cacheInspectorMock.checkAssetsCache).toHaveBeenCalled();
  });
});
