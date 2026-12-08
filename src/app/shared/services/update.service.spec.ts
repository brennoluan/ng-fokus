import { discardPeriodicTasks, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { UpdateService } from './update.service';

describe('UpdateService', () => {
  let versionUpdates$: Subject<VersionEvent>;
  let unrecoverable$: Subject<any>;
  let swUpdateMock: {
    isEnabled: boolean;
    versionUpdates: Subject<VersionEvent>;
    unrecoverable: Subject<any>;
    checkForUpdate: jasmine.Spy;
    activateUpdate: jasmine.Spy;
  };

  beforeEach(() => {
    versionUpdates$ = new Subject<VersionEvent>();
    unrecoverable$ = new Subject<any>();
    swUpdateMock = {
      isEnabled: true,
      versionUpdates: versionUpdates$,
      unrecoverable: unrecoverable$,
      checkForUpdate: jasmine.createSpy('checkForUpdate').and.resolveTo(true),
      activateUpdate: jasmine.createSpy('activateUpdate').and.resolveTo(true),
    };
  });

  it('should do nothing when SwUpdate is disabled', async () => {
    swUpdateMock.isEnabled = false;
    TestBed.configureTestingModule({
      providers: [{ provide: SwUpdate, useValue: swUpdateMock }],
    });
    const service = TestBed.inject(UpdateService);

    expect(await service.checkForUpdate()).toBeFalse();
    expect(swUpdateMock.checkForUpdate).not.toHaveBeenCalled();
  });

  it('should check for updates periodically, handle versionUpdates, and handle unrecoverable', fakeAsync(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: SwUpdate, useValue: swUpdateMock }],
    });
    const service = TestBed.inject(UpdateService);
    const promptSpy = spyOn(service, 'promptUserToUpdate');
    const reloadSpy = spyOn<any>(service, 'reloadPage');
    const alertSpy = spyOn(window, 'alert');
    spyOn(console, 'log');

    tick(60 * 500);
    expect(swUpdateMock.checkForUpdate).toHaveBeenCalled();

    versionUpdates$.next({ type: 'VERSION_DETECTED' } as VersionEvent);
    expect(promptSpy).not.toHaveBeenCalled();

    versionUpdates$.next({ type: 'VERSION_READY' } as VersionEvent);
    expect(promptSpy).toHaveBeenCalled();

    unrecoverable$.next({ reason: 'broken' });
    expect(alertSpy).toHaveBeenCalledWith('Error occurred. The app will reload.');
    expect(reloadSpy).toHaveBeenCalled();

    discardPeriodicTasks();
  }));

  it('should return false and log error if checkForUpdate throws', async () => {
    const err = new Error('network');
    swUpdateMock.checkForUpdate.and.rejectWith(err);
    TestBed.configureTestingModule({
      providers: [{ provide: SwUpdate, useValue: swUpdateMock }],
    });
    const service = TestBed.inject(UpdateService);
    const errorSpy = spyOn(console, 'error');

    const result = await service.checkForUpdate();
    expect(result).toBeFalse();
    expect(errorSpy).toHaveBeenCalledWith('Error checking for updates: ', err);
  });

  it('should handle promptUserToUpdate for cancel, accept success, and accept error', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: SwUpdate, useValue: swUpdateMock }],
    });
    const service = TestBed.inject(UpdateService);
    const confirmSpy = spyOn(window, 'confirm').and.returnValue(false);
    const reloadSpy = spyOn<any>(service, 'reloadPage');
    const errorSpy = spyOn(console, 'error');

    service.promptUserToUpdate();
    expect(swUpdateMock.activateUpdate).not.toHaveBeenCalled();

    confirmSpy.and.returnValue(true);
    service.promptUserToUpdate();
    await Promise.resolve();
    expect(reloadSpy).toHaveBeenCalled();

    const updateErr = new Error('activate failed');
    swUpdateMock.activateUpdate.and.rejectWith(updateErr);
    service.promptUserToUpdate();
    await Promise.resolve();
    await Promise.resolve();
    expect(errorSpy).toHaveBeenCalledWith('Error updating: ', updateErr);
  });
});
