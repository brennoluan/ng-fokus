import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { SwPush } from '@angular/service-worker';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NotificationMessage } from './notification-message';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly vapidPublicKey = environment.vapidPublicKey;
  private readonly baseUrl = environment.apiUrl;

  constructor(
    private swPush: SwPush,
    private httpClient: HttpClient,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {
    this.subscribeToNotifications();
  }

  requestPermission(): Promise<NotificationPermission> {
    if (!this.notificationSupported) {
      return Promise.reject('Notifications are not supported on this platform');
    }

    return window.Notification.requestPermission();
  }

  showNotification(title: string, options?: NotificationOptions): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    if (!this.notificationSupported) {
      console.warn('Notifications not supported');
      return;
    }

    if (window.Notification.permission === 'granted') {
      new window.Notification(title, options);
    } else {
      console.warn('Permission denied');
    }
  }

  private get notificationSupported(): boolean {
    return isPlatformBrowser(this.platformId) && 'Notification' in window;
  }

  private subscribeToNotifications(): void {
    if (!this.swPush.isEnabled || !this.vapidPublicKey) {
      return;
    }

    this.swPush
      .requestSubscription({
        serverPublicKey: this.vapidPublicKey,
      })
      .then((subscription) => {
        this.sendSubscriptionToServer(subscription).subscribe({
          error: (error) =>
            console.error('Could not send subscription to server', error),
        });
      })
      .catch((error) => {
        console.error('Could not subscribe to notifications', error);
      });
  }

  private sendSubscriptionToServer(
    subscription: PushSubscription,
  ): Observable<NotificationMessage> {
    return this.httpClient.post<NotificationMessage>(
      `${this.baseUrl}/subscribe`,
      subscription,
    );
  }
}
