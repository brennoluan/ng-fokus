import { isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class CacheInspectorService {
  private platformId = inject(PLATFORM_ID);

  constructor() {}

  async checkAssetsCache(): Promise<void> {
    if (!isPlatformBrowser(this.platformId) || typeof caches === 'undefined') {
      return;
    }

    try {
      const cacheNames = await caches.keys();

      for (const cacheName of cacheNames) {
        if (cacheName.includes('ngsw')) {
          const cache = await caches.open(cacheName);
          const cachedRequests = await cache.keys();

          console.log(`\nCache encontrado: ${cacheName}`);
          console.log('Assets em cache:');

          cachedRequests
            .filter((request) => request.url.includes('/assets'))
            .forEach((request) => {
              console.log(`- ${new URL(request.url).pathname}`);
            });
        }
      }
    } catch (error) {
      console.error('Erro ao verificar cache:', error);
    }
  }
}
