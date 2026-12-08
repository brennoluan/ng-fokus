import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  effect,
  inject,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ContextService, ContextType } from '../../services/context.service';
import { FormsModule } from '@angular/forms';
import { AudioService } from '../../services/audio.service';
import { NotificationService } from '../../services/notifications.service';
import { SwPush } from '@angular/service-worker';
import { NotificationMessage } from '../../services/notification-message';

@Component({
  selector: 'app-timer-control',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './timer-control.component.html',
  styleUrl: './timer-control.component.scss',
})
export class TimerControlComponent implements OnInit, OnDestroy {
  timerFormat = '';

  isTimerStarted = false;

  timerInSeconds = 30;

  hasPlaySong = false;

  private intervalId: ReturnType<typeof setInterval> | null = null;

  private contextService = inject(ContextService);
  private audioService = inject(AudioService);
  private destroyRef = inject(DestroyRef);

  context = this.contextService.contextSignal$;

  constructor(
    private swPush: SwPush,
    private notificationService: NotificationService,
  ) {
    effect(() => {
      this.setTimerSecond();
      this.configTimer();
    });
  }

  ngOnInit(): void {
    if (!this.swPush.isEnabled) {
      return;
    }

    this.swPush.messages
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((message) => {
        const notificationMessage = message as NotificationMessage;
        this.notificationService.showNotification(
          notificationMessage.title || 'Notificação',
          {
            body: notificationMessage.body,
          },
        );
      });
  }

  ngOnDestroy(): void {
    this.clearTimerInterval();
  }

  onStartClick(): void {
    this.clearTimerInterval();
    this.intervalId = setInterval(() => {
      this.countdown();
    }, 1000);

    this.isTimerStarted = true;
    this.audioService.play('play');
  }

  onPauseClick(): void {
    this.isTimerStarted = false;
    this.clearTimerInterval();

    this.audioService.play('pause');
  }

  onChangeContext(context: ContextType): void {
    this.contextService.updateContext(context);
  }

  onToggleMusicClick(): void {
    if (this.hasPlaySong) {
      this.audioService.play('environment');
      return;
    }

    this.audioService.stop('environment');
  }

  private countdown(): void {
    if (this.timerInSeconds <= 0) {
      this.audioService.play('beep');

      this.resetTimer();
      this.setTimerSecond();
      this.configTimer();

      this.sendNotification();

      return;
    }

    this.timerInSeconds -= 1;
    this.configTimer();
  }

  private resetTimer(): void {
    this.isTimerStarted = false;
    this.clearTimerInterval();
  }

  private clearTimerInterval(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private configTimer(): void {
    this.timerFormat = new Date(this.timerInSeconds * 1000).toLocaleTimeString(
      'pt-Br',
      { minute: '2-digit', second: '2-digit' },
    );
  }

  private setTimerSecond(): void {
    switch (this.context()) {
      case 'foco':
        this.timerInSeconds = 30;
        break;
      case 'descanso-curto':
        this.timerInSeconds = 5;
        break;
      case 'descanso-longo':
        this.timerInSeconds = 15;
        break;
    }
  }

  private async sendNotification(): Promise<void> {
    try {
      await this.notificationService.requestPermission();
      const context = this.context();

      if (context.includes('descanso')) {
        this.notificationService.showNotification('Notificação', {
          body: 'Tempo de descanso finalizado!',
        });

        return;
      }

      this.notificationService.showNotification('Notificação', {
        body: 'Tempo de foco finalizado!',
      });
    } catch (error) {
      console.error('Error request notification ', error);
    }
  }
}
