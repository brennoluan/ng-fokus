import { TestBed } from '@angular/core/testing';
import { AudioService } from './audio.service';

describe('AudioService', () => {
  let service: AudioService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AudioService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should play, pause, and stop existing tracks', () => {
    const tracks = (service as any).audioTracks as Map<string, any>;
    const playSpy = spyOn(tracks.get('play'), 'play');
    const pauseSpy = spyOn(tracks.get('play'), 'pause');
    const stopSpy = spyOn(tracks.get('play'), 'stop');

    service.play('play');
    service.pause('play');
    service.stop('play');

    expect(playSpy).toHaveBeenCalled();
    expect(pauseSpy).toHaveBeenCalled();
    expect(stopSpy).toHaveBeenCalled();
  });

  it('should safely ignore unknown track names', () => {
    expect(() => service.play('unknown')).not.toThrow();
    expect(() => service.pause('unknown')).not.toThrow();
    expect(() => service.stop('unknown')).not.toThrow();
  });
});
