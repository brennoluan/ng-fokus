import { isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import {
  BehaviorSubject,
  EMPTY,
  filter,
  Observable,
  of,
  switchMap,
  take,
} from 'rxjs';
import { TaskItem } from '../components/task-manager/task-item';
import * as CryptoJS from 'crypto-js';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class IndexedDbService {
  private db$: BehaviorSubject<IDBDatabase | null> =
    new BehaviorSubject<IDBDatabase | null>(null);
  private readonly store = { name: 'tasks', key: 'uuid' };
  private dbReady$ = new BehaviorSubject<boolean>(false);
  private readonly secretKey = environment.encryptionKey;

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {
    if (isPlatformBrowser(this.platformId)) {
      this.initDB();
    }
  }

  private initDB(): void {
    const request = indexedDB.open('TaskManagerDB', 1);

    request.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(this.store.name)) {
        db.createObjectStore(this.store.name, { keyPath: this.store.key });
      }
    };

    request.onsuccess = (e) => {
      this.db$.next((e.target as IDBOpenDBRequest).result);
      this.dbReady$.next(true);
    };

    request.onerror = (e) => {
      console.error('Failed to open IndexedDB:', (e.target as IDBOpenDBRequest).error);
    };
  }

  private encrypt(data: any): string {
    return CryptoJS.AES.encrypt(
      JSON.stringify(data),
      this.secretKey,
    ).toString();
  }

  private decrypt(encryptedData: string): any {
    const bytes = CryptoJS.AES.decrypt(encryptedData, this.secretKey);
    return JSON.parse(bytes.toString(CryptoJS.enc.Utf8));
  }

  private waitForDB(): Observable<boolean> {
    return this.dbReady$.pipe(
      filter((ready) => ready),
      take(1),
    );
  }

  private get store$(): IDBObjectStore {
    if (!isPlatformBrowser(this.platformId)) {
      throw new Error('IndexedDB is only available in browser');
    }

    const db = this.db$.getValue();
    return (
      db
        ?.transaction(this.store.name, 'readwrite')
        .objectStore(this.store.name) ??
      (() => {
        throw new Error('DB not initialized');
      })()
    );
  }

  addTask(task: TaskItem): Observable<TaskItem> {
    if (!isPlatformBrowser(this.platformId)) {
      return EMPTY;
    }

    return this.waitForDB().pipe(
      switchMap(
        () =>
          new Observable<TaskItem>((obs) => {
            const encryptedTask = {
              uuid: task.uuid,
              encryptedData: this.encrypt({
                ...task,
              }),
            };
            const req = this.store$.add(encryptedTask);
            req.onsuccess = () => {
              obs.next(task);
              obs.complete();
            };
            req.onerror = () => obs.error('Add task failed');
          }),
      ),
    );
  }

  listAllTasks(): Observable<TaskItem[]> {
    if (!isPlatformBrowser(this.platformId)) {
      return of([]);
    }

    return this.waitForDB().pipe(
      switchMap(
        () =>
          new Observable<TaskItem[]>((obs) => {
            const req = this.store$.getAll();
            req.onsuccess = () => {
              try {
                const decryptedTasks = req.result.map((encryptedTask) => {
                  const decryptedData = this.decrypt(
                    encryptedTask.encryptedData,
                  );
                  return {
                    ...decryptedData,
                    uuid: encryptedTask.uuid,
                  };
                });
                obs.next(decryptedTasks);
                obs.complete();
              } catch (error) {
                obs.error('Decryption failed');
              }
            };
            req.onerror = () => obs.error('List tasks failed');
          }),
      ),
    );
  }

  clearAllTasks(): Observable<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return EMPTY;
    }

    return this.waitForDB().pipe(
      switchMap(
        () =>
          new Observable<void>((obs) => {
            const req = this.store$.clear();
            req.onsuccess = () => {
              obs.next();
              obs.complete();
            };
            req.onerror = () => obs.error('Clear task failed');
          }),
      ),
    );
  }
}
