import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TaskItem } from '../components/task-manager/task-item';
import { IndexedDbService } from './indexed-db.service';

describe('IndexedDbService', () => {
  const sampleTask: TaskItem = {
    uuid: '123',
    description: 'Estudar Angular',
    isActive: false,
  };

  describe('on server platform', () => {
    let service: IndexedDbService;

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
      });
      service = TestBed.inject(IndexedDbService);
    });

    it('should return EMPTY / empty list and throw on store$ access', (done) => {
      expect(() => (service as any).store$).toThrowError(
        'IndexedDB is only available in browser',
      );

      let addEmitted = false;
      service.addTask(sampleTask).subscribe({
        next: () => (addEmitted = true),
        complete: () => expect(addEmitted).toBeFalse(),
      });

      let clearEmitted = false;
      service.clearAllTasks().subscribe({
        next: () => (clearEmitted = true),
        complete: () => expect(clearEmitted).toBeFalse(),
      });

      service.listAllTasks().subscribe((tasks) => {
        expect(tasks).toEqual([]);
        done();
      });
    });
  });

  describe('on browser platform', () => {
    let openRequest: any;
    let fakeStore: any;
    let fakeDb: any;
    let service: IndexedDbService;

    beforeEach(() => {
      openRequest = {
        result: null,
        error: new Error('open error'),
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
      };

      fakeStore = {
        add: jasmine.createSpy('add'),
        getAll: jasmine.createSpy('getAll'),
        clear: jasmine.createSpy('clear'),
      };

      fakeDb = {
        objectStoreNames: {
          contains: jasmine.createSpy('contains').and.returnValue(false),
        },
        createObjectStore: jasmine.createSpy('createObjectStore'),
        transaction: jasmine.createSpy('transaction').and.returnValue({
          objectStore: () => fakeStore,
        }),
      };

      spyOn(indexedDB, 'open').and.returnValue(openRequest);

      TestBed.configureTestingModule({
        providers: [{ provide: PLATFORM_ID, useValue: 'browser' }],
      });
      service = TestBed.inject(IndexedDbService);
    });

    it('should throw when accessing store$ before DB is initialized', () => {
      expect(() => (service as any).store$).toThrowError('DB not initialized');
    });

    it('should create object store on upgrade needed only if missing', () => {
      openRequest.result = fakeDb;
      openRequest.onupgradeneeded({ target: openRequest });
      expect(fakeDb.createObjectStore).toHaveBeenCalledWith('tasks', {
        keyPath: 'uuid',
      });

      fakeDb.createObjectStore.calls.reset();
      fakeDb.objectStoreNames.contains.and.returnValue(true);
      openRequest.onupgradeneeded({ target: openRequest });
      expect(fakeDb.createObjectStore).not.toHaveBeenCalled();
    });

    it('should log error when opening IndexedDB fails', () => {
      const errorSpy = spyOn(console, 'error');
      openRequest.onerror({ target: openRequest });
      expect(errorSpy).toHaveBeenCalledWith(
        'Failed to open IndexedDB:',
        openRequest.error,
      );
    });

    it('should add and list encrypted tasks successfully', (done) => {
      openRequest.result = fakeDb;
      openRequest.onsuccess({ target: openRequest });

      let savedPayload: any;
      fakeStore.add.and.callFake((payload: any) => {
        savedPayload = payload;
        const req: any = {};
        setTimeout(() => req.onsuccess?.());
        return req;
      });

      fakeStore.getAll.and.callFake(() => {
        const req: any = { result: [savedPayload] };
        setTimeout(() => req.onsuccess?.());
        return req;
      });

      service.addTask(sampleTask).subscribe((added) => {
        expect(added).toEqual(sampleTask);
        expect(savedPayload.uuid).toBe(sampleTask.uuid);
        expect(typeof savedPayload.encryptedData).toBe('string');

        service.listAllTasks().subscribe((tasks) => {
          expect(tasks).toEqual([sampleTask]);
          done();
        });
      });
    });

    it('should emit errors when add, list, decrypt, or clear fails', (done) => {
      openRequest.result = fakeDb;
      openRequest.onsuccess({ target: openRequest });

      fakeStore.add.and.callFake(() => {
        const req: any = {};
        setTimeout(() => req.onerror?.());
        return req;
      });

      service.addTask(sampleTask).subscribe({
        error: (err) => {
          expect(err).toBe('Add task failed');

          fakeStore.getAll.and.callFake(() => {
            const req: any = {
              result: [{ uuid: '1', encryptedData: 'invalid-cipher' }],
            };
            setTimeout(() => req.onsuccess?.());
            return req;
          });

          service.listAllTasks().subscribe({
            error: (decryptErr) => {
              expect(decryptErr).toBe('Decryption failed');

              fakeStore.getAll.and.callFake(() => {
                const req: any = {};
                setTimeout(() => req.onerror?.());
                return req;
              });

              service.listAllTasks().subscribe({
                error: (listErr) => {
                  expect(listErr).toBe('List tasks failed');

                  fakeStore.clear.and.callFake(() => {
                    const req: any = {};
                    setTimeout(() => req.onerror?.());
                    return req;
                  });

                  service.clearAllTasks().subscribe({
                    error: (clearErr) => {
                      expect(clearErr).toBe('Clear task failed');
                      done();
                    },
                  });
                },
              });
            },
          });
        },
      });
    });

    it('should clear all tasks successfully', (done) => {
      openRequest.result = fakeDb;
      openRequest.onsuccess({ target: openRequest });

      fakeStore.clear.and.callFake(() => {
        const req: any = {};
        setTimeout(() => req.onsuccess?.());
        return req;
      });

      service.clearAllTasks().subscribe({
        complete: () => {
          expect(fakeStore.clear).toHaveBeenCalled();
          done();
        },
      });
    });
  });
});
