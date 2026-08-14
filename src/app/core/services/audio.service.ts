import { DestroyRef, Injectable, inject, signal, type Signal } from '@angular/core';

export type SoundEffectId =
  | 'culture_notification'
  | 'cme_impact'
  | 'dyson_tier_complete'
  | 'mercury_build_complete';
export type MusicTrackId = 'space_ambient';

interface AudioVolumes {
  readonly master: number;
  readonly music: number;
  readonly sfx: number;
}

const SFX_PATHS: Readonly<Record<SoundEffectId, string>> = {
  culture_notification: '/assets/ai/audio/events/notification.wav',
  cme_impact: '/assets/ai/audio/events/cme-impact.wav',
  dyson_tier_complete: '/assets/ai/audio/milestones/dyson-tier.wav',
  mercury_build_complete: '/assets/ai/audio/milestones/mercury-build.wav',
};

const MUSIC_PATHS: Readonly<Record<MusicTrackId, string>> = {
  space_ambient: '/assets/ai/audio/ambient/space.wav',
};

/** User-gesture-gated Web Audio playback and gain routing. */
@Injectable({ providedIn: 'root' })
export class AudioService {
  private readonly destroyRef = inject(DestroyRef);
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicSource: AudioBufferSourceNode | null = null;
  private musicRequestId = 0;
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly pendingBuffers = new Map<string, Promise<AudioBuffer | null>>();
  private volumes: AudioVolumes = { master: 0, music: 1, sfx: 1 };
  private readonly initialisedState = signal(false);

  readonly isInitialised: Signal<boolean> = this.initialisedState.asReadonly();

  constructor() {
    this.destroyRef.onDestroy(() => this.destroy());
  }

  initialise(): void {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    this.context = new AudioContext();
    this.masterGain = this.context.createGain();
    this.musicGain = this.context.createGain();
    this.sfxGain = this.context.createGain();
    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(this.context.destination);
    this.applyGainValues();
    this.initialisedState.set(true);
  }

  setVolumes(volumes: AudioVolumes): void {
    this.volumes = {
      master: this.clampVolume(volumes.master),
      music: this.clampVolume(volumes.music),
      sfx: this.clampVolume(volumes.sfx),
    };
    this.applyGainValues();
  }

  playSfx(id: SoundEffectId): void {
    if (!this.context || !this.sfxGain) return;
    void this.playOneShot(SFX_PATHS[id], this.sfxGain);
  }

  playMusic(id: MusicTrackId): void {
    if (!this.context || !this.musicGain) return;
    this.stopMusic();
    const requestId = this.musicRequestId;
    const context = this.context;
    const gain = this.musicGain;
    void this.loadBuffer(MUSIC_PATHS[id]).then((buffer) => {
      if (!buffer || this.context !== context || this.musicSource !== null
        || requestId !== this.musicRequestId) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain);
      source.start();
      this.musicSource = source;
    });
  }

  stopMusic(): void {
    this.musicRequestId += 1;
    this.musicSource?.stop();
    this.musicSource?.disconnect();
    this.musicSource = null;
  }

  private async playOneShot(path: string, gain: GainNode): Promise<void> {
    const buffer = await this.loadBuffer(path);
    if (!buffer || !this.context) return;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    source.addEventListener('ended', () => source.disconnect(), { once: true });
    source.start();
  }

  private loadBuffer(path: string): Promise<AudioBuffer | null> {
    const cached = this.buffers.get(path);
    if (cached) return Promise.resolve(cached);
    const pending = this.pendingBuffers.get(path);
    if (pending) return pending;
    const request = this.fetchBuffer(path);
    this.pendingBuffers.set(path, request);
    return request;
  }

  private async fetchBuffer(path: string): Promise<AudioBuffer | null> {
    const context = this.context;
    try {
      const response = await fetch(path);
      if (!response.ok || !context) return null;
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      if (this.context !== context) return null;
      this.buffers.set(path, buffer);
      return buffer;
    } catch (error) {
      console.warn(`[AudioService] Could not load ${path}:`, error);
      return null;
    } finally {
      this.pendingBuffers.delete(path);
    }
  }

  private applyGainValues(): void {
    if (this.masterGain) this.masterGain.gain.value = this.volumes.master;
    if (this.musicGain) this.musicGain.gain.value = this.volumes.music;
    if (this.sfxGain) this.sfxGain.gain.value = this.volumes.sfx;
  }

  private clampVolume(value: number): number {
    return Math.max(0, Math.min(1, value));
  }

  private destroy(): void {
    this.stopMusic();
    this.musicGain?.disconnect();
    this.sfxGain?.disconnect();
    this.masterGain?.disconnect();
    const context = this.context;
    this.context = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.masterGain = null;
    this.buffers.clear();
    this.pendingBuffers.clear();
    this.initialisedState.set(false);
    if (context && context.state !== 'closed') void context.close();
  }
}
