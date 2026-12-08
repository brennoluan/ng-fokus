import { isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, PLATFORM_ID } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  requestPermission(): Promise<NotificationPermission> {
    if (!this.notificationSuported) {
      return Promise.reject('Notifications are not supported on this platform');
    }

    return window.Notification.requestPermission();
  }

  showNotification(title: string, options?: NotificationOptions): void {
    if (!this.notificationSuported) {
      console.warn('Notifications not supported');
      return;
    }

    if (window.Notification.permission === 'granted') {
      new window.Notification(title, options);
    } else {
      console.warn('Permission denied');
    }
  }

  private get notificationSuported(): boolean {
    return isPlatformBrowser(this.platformId) && 'Notification' in window;
  }
}
