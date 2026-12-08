import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CacheInspectorService } from './cache-inspector.service';

describe('CacheInspectorService', () => {
  it('should return early on server platform', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
    });
    const service = TestBed.inject(CacheInspectorService);
    const keysSpy = spyOn(caches, 'keys');

    await service.checkAssetsCache();

    expect(keysSpy).not.toHaveBeenCalled();
  });

  it('should inspect ngsw caches and log cached assets', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: 'browser' }],
    });
    const service = TestBed.inject(CacheInspectorService);

    const fakeCache = {
      keys: jasmine
        .createSpy('keys')
        .and.resolveTo([
          { url: 'http://localhost:4200/assets/images/foco.png' },
          { url: 'http://localhost:4200/index.html' },
        ]),
    };

    spyOn(caches, 'keys').and.resolveTo(['ngsw:db:assets', 'other-cache']);
    const openSpy = spyOn(caches, 'open').and.resolveTo(fakeCache as any);
    const logSpy = spyOn(console, 'log');

    await service.checkAssetsCache();

    expect(openSpy).toHaveBeenCalledOnceWith('ngsw:db:assets');
    expect(logSpy).toHaveBeenCalledWith('\nCache encontrado: ngsw:db:assets');
    expect(logSpy).toHaveBeenCalledWith('Assets em cache:');
    expect(logSpy).toHaveBeenCalledWith('- /assets/images/foco.png');
  });

  it('should log an error if caches.keys fails', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: 'browser' }],
    });
    const service = TestBed.inject(CacheInspectorService);
    const err = new Error('cache failure');

    spyOn(caches, 'keys').and.rejectWith(err);
    const errorSpy = spyOn(console, 'error');

    await service.checkAssetsCache();

    expect(errorSpy).toHaveBeenCalledWith('Erro ao verificar cache:', err);
  });
});
