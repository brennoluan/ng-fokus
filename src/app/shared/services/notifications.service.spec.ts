import { PLATFORM_ID } from '@angular/core';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SwPush } from '@angular/service-worker';
import { environment } from '../../../environments/environment';
import { NotificationService } from './notifications.service';

describe('NotificationService', () => {
  let httpMock: HttpTestingController;
  let swPushMock: {
    isEnabled: boolean;
    requestSubscription: jasmine.Spy;
  };
  let originalNotification: typeof window.Notification;

  beforeEach(() => {
    originalNotification = window.Notification;
    swPushMock = {
      isEnabled: false,
      requestSubscription: jasmine.createSpy('requestSubscription'),
    };
  });

  afterEach(() => {
    Object.defineProperty(window, 'Notification', {
      value: originalNotification,
      configurable: true,
      writable: true,
    });
    httpMock?.verify();
  });

  it('should return silently on server platform and reject requestPermission', async () => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        { provide: SwPush, useValue: swPushMock },
        { provide: PLATFORM_ID, useValue: 'server' },
      ],
    });
    const service = TestBed.inject(NotificationService);
    httpMock = TestBed.inject(HttpTestingController);
    const warnSpy = spyOn(console, 'warn');

    service.showNotification('Title');
    expect(warnSpy).not.toHaveBeenCalled();

    await expectAsync(service.requestPermission()).toBeRejectedWith(
      'Notifications are not supported on this platform',
    );
  });

  it('should request permission and show notifications when granted or warn when denied', async () => {
    const notificationSpy = jasmine.createSpy('Notification');
    Object.defineProperty(notificationSpy, 'permission', {
      get: () => currentPermission,
      configurable: true,
    });
    (notificationSpy as any).requestPermission = jasmine
      .createSpy('requestPermission')
      .and.resolveTo('granted');

    let currentPermission: NotificationPermission = 'granted';
    Object.defineProperty(window, 'Notification', {
      value: notificationSpy,
      configurable: true,
      writable: true,
    });

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        { provide: SwPush, useValue: swPushMock },
        { provide: PLATFORM_ID, useValue: 'browser' },
      ],
    });
    const service = TestBed.inject(NotificationService);
    httpMock = TestBed.inject(HttpTestingController);
    const warnSpy = spyOn(console, 'warn');

    const permission = await service.requestPermission();
    expect(permission).toBe('granted');

    service.showNotification('Test', { body: 'Hello' });
    expect(notificationSpy).toHaveBeenCalledWith('Test', { body: 'Hello' });

    currentPermission = 'denied';
    service.showNotification('Test');
    expect(warnSpy).toHaveBeenCalledWith('Permission denied');

    spyOnProperty<any>(service, 'notificationSupported', 'get').and.returnValue(
      false,
    );
    service.showNotification('Test');
    expect(warnSpy).toHaveBeenCalledWith('Notifications not supported');
  });

  it('should subscribe to push notifications and send subscription to server', async () => {
    const fakeSubscription = { endpoint: 'https://push.example/1' } as PushSubscription;
    swPushMock.isEnabled = true;
    swPushMock.requestSubscription.and.resolveTo(fakeSubscription);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        { provide: SwPush, useValue: swPushMock },
        { provide: PLATFORM_ID, useValue: 'browser' },
      ],
    });
    const service = TestBed.inject(NotificationService);
    httpMock = TestBed.inject(HttpTestingController);

    (service as any).vapidPublicKey = 'TEST_VAPID_KEY';
    (service as any).subscribeToNotifications();
    await Promise.resolve();

    const req = httpMock.expectOne(`${environment.apiUrl}/subscribe`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(fakeSubscription);
    req.flush({ title: 'ok', body: 'ok' });
  });

  it('should log error when sending subscription to server fails or requestSubscription rejects', async () => {
    const fakeSubscription = { endpoint: 'https://push.example/2' } as PushSubscription;
    swPushMock.isEnabled = true;
    swPushMock.requestSubscription.and.resolveTo(fakeSubscription);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        { provide: SwPush, useValue: swPushMock },
        { provide: PLATFORM_ID, useValue: 'browser' },
      ],
    });
    const service = TestBed.inject(NotificationService);
    httpMock = TestBed.inject(HttpTestingController);
    const errorSpy = spyOn(console, 'error');

    (service as any).vapidPublicKey = 'TEST_VAPID_KEY';
    (service as any).subscribeToNotifications();
    await Promise.resolve();

    const req = httpMock.expectOne(`${environment.apiUrl}/subscribe`);
    req.error(new ProgressEvent('error'));
    expect(errorSpy).toHaveBeenCalledWith(
      'Could not send subscription to server',
      jasmine.anything(),
    );

    const pushErr = new Error('denied');
    swPushMock.requestSubscription.and.rejectWith(pushErr);
    (service as any).subscribeToNotifications();
    await Promise.resolve();
    await Promise.resolve();

    expect(errorSpy).toHaveBeenCalledWith(
      'Could not subscribe to notifications',
      pushErr,
    );
  });
});
