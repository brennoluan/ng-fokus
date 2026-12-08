import { Component, effect, inject, OnInit } from '@angular/core';
import { UpdateService } from './shared/services/update.service';
import { NotificationService } from './shared/services/notifications.service';
import { ConnectivityService } from './shared/services/connectivity.service';
import { CacheInspectorService } from './shared/services/cache-inspector.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent implements OnInit {
  private updateService = inject(UpdateService);
  private notificationService = inject(NotificationService);
  private connectivityService = inject(ConnectivityService);
  private cacheInspector = inject(CacheInspectorService);

  constructor() {
    effect(() => {
      if (!this.connectivityService.isOnline()) {
        this.notificationService.showNotification('Notificacao', {
          body: 'Voce esta offline :(',
        });
        return;
      }

      this.notificationService.showNotification('Notificacao', {
        body: 'Voce esta online :)',
      });
    });
  }

  async ngOnInit(): Promise<void> {
    const hasUpdate = await this.updateService.checkForUpdate();

    if (hasUpdate) {
      console.log('Update searched and found');
    }

    this.cacheInspector.checkAssetsCache();
  }
}
