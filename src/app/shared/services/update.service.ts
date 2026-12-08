import { Injectable } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { filter, interval, tap } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class UpdateService {
  constructor(private swUpdate: SwUpdate) {
    this.initializeUpdateChecks();
  }

  initializeUpdateChecks(): void {
    if (!this.swUpdate.isEnabled) return;

    interval(60 * 500).subscribe(() => this.checkForUpdate());
    this.swUpdate.versionUpdates
      .pipe(
        tap((event) => console.log(event)),
        filter((event) => event.type === 'VERSION_READY'),
      )
      .subscribe(() => this.promptUserToUpdate());

    this.swUpdate.unrecoverable.subscribe(() => {
      alert('Error occurred. The app will reload.');
      window.location.reload();
    });
  }

  async checkForUpdate(): Promise<boolean> {
    if (!this.swUpdate.isEnabled) return false;

    try {
      return await this.swUpdate.checkForUpdate();
    } catch (error) {
      console.error('Error checking for updates: ', error);
      return false;
    }
  }

  promptUserToUpdate(): void {
    if (confirm('Nova versão disponível. Deseja atualizar agora?')) {
      this.swUpdate
        .activateUpdate()
        .then(() => window.location.reload())
        .catch((error) => console.error('Error updating: ', error));
    }
  }
}
