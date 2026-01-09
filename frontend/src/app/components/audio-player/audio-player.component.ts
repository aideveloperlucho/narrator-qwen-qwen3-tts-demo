import { Component, Input, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-audio-player',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './audio-player.component.html',
  styleUrls: ['./audio-player.component.scss']
})
export class AudioPlayerComponent implements OnInit, AfterViewInit, OnDestroy, OnChanges {
  @Input() audioUrl?: string;
  @ViewChild('audioElement') audioElementRef?: ElementRef<HTMLAudioElement>;

  audioElement?: HTMLAudioElement;
  isPlaying = false;
  currentTime = 0;
  duration = 0;
  volume = 1;
  playbackRate = 1;
  audioBlobUrl?: SafeResourceUrl;
  waveformBars: number[] = [];

  constructor(private sanitizer: DomSanitizer) {}

  ngOnInit() {
    // Generate waveform bars once
    this.waveformBars = this.getWaveformBars();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['audioUrl'] && this.audioUrl) {
      this.loadAudio();
    }
  }

  ngAfterViewInit() {
    // Initialize audio element when view is ready
    this.initializeAudioElement();
  }

  private initializeAudioElement() {
    // Use setTimeout to ensure the view is fully initialized
    setTimeout(() => {
      if (this.audioElementRef?.nativeElement) {
        this.audioElement = this.audioElementRef.nativeElement;
        this.setupAudioListeners();
      } else if (this.audioBlobUrl) {
        // If audioBlobUrl is set but element not found, try again
        setTimeout(() => this.initializeAudioElement(), 100);
      }
    }, 0);
  }

  ngOnDestroy() {
    if (this.audioBlobUrl) {
      URL.revokeObjectURL(this.audioUrl || '');
    }
  }

  async loadAudio() {
    if (!this.audioUrl) return;

    // If it's already a blob URL, use it
    if (this.audioUrl.startsWith('blob:')) {
      this.audioBlobUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.audioUrl);
      this.initializeAudioElement();
      return;
    }

    // Otherwise fetch and create blob URL
    try {
      const response = await fetch(this.audioUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      this.audioBlobUrl = this.sanitizer.bypassSecurityTrustResourceUrl(blobUrl);
      // Initialize audio element after blob URL is set
      this.initializeAudioElement();
    } catch (error) {
      console.error('Error loading audio:', error);
    }
  }

  setupAudioListeners() {
    if (!this.audioElement) return;

    this.audioElement.addEventListener('loadedmetadata', () => {
      if (this.audioElement) {
        this.duration = this.audioElement.duration;
      }
    });

    this.audioElement.addEventListener('timeupdate', () => {
      if (this.audioElement) {
        this.currentTime = this.audioElement.currentTime;
      }
    });

    this.audioElement.addEventListener('ended', () => {
      this.isPlaying = false;
      if (this.audioElement) {
        this.audioElement.currentTime = 0;
      }
    });

    this.audioElement.addEventListener('play', () => {
      this.isPlaying = true;
    });

    this.audioElement.addEventListener('pause', () => {
      this.isPlaying = false;
    });
  }

  async togglePlay() {
    // Ensure audio element is available
    if (!this.audioElement) {
      if (this.audioElementRef?.nativeElement) {
        this.audioElement = this.audioElementRef.nativeElement;
        this.setupAudioListeners();
      } else {
        console.error('Audio element not available');
        return;
      }
    }
    
    if (!this.audioElement) {
      console.error('Audio element not available');
      return;
    }

    // Ensure audio is loaded
    if (this.audioElement.readyState < 2) {
      // Wait for audio to load
      await new Promise((resolve) => {
        if (this.audioElement) {
          this.audioElement.addEventListener('canplay', resolve, { once: true });
          this.audioElement.load();
        }
      });
    }

    try {
      if (this.isPlaying) {
        await this.audioElement.pause();
      } else {
        await this.audioElement.play();
      }
    } catch (err) {
      console.error('Error toggling playback:', err);
    }
  }

  seekTo(time: number) {
    if (this.audioElement && time >= 0 && time <= this.duration) {
      this.audioElement.currentTime = time;
    }
  }

  rewind() {
    if (this.audioElement) {
      this.audioElement.currentTime = Math.max(0, this.audioElement.currentTime - 10);
    }
  }

  fastForward() {
    if (this.audioElement) {
      this.audioElement.currentTime = Math.min(
        this.duration,
        this.audioElement.currentTime + 10
      );
    }
  }

  setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.audioElement) {
      this.audioElement.volume = this.volume;
    }
  }

  setPlaybackRate(rate: number) {
    this.playbackRate = rate;
    if (this.audioElement) {
      this.audioElement.playbackRate = rate;
    }
  }

  download() {
    if (!this.audioUrl) return;

    // If audioBlobUrl is a SafeResourceUrl, extract the actual URL
    const url = typeof this.audioBlobUrl === 'string' 
      ? this.audioBlobUrl 
      : (this.audioBlobUrl as any)?.changingThisBreaksApplicationSecurity || this.audioUrl;

    const link = document.createElement('a');
    link.href = url;
    link.download = `tts-audio-${Date.now()}.wav`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  formatTime(seconds: number): string {
    if (!isFinite(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  getProgressPercentage(): number {
    if (this.duration === 0) return 0;
    return (this.currentTime / this.duration) * 100;
  }

  getWaveformBars(): number[] {
    const bars: number[] = [];
    for (let i = 0; i < 50; i++) {
      bars.push(Math.random() * 60 + 20);
    }
    return bars;
  }

  onProgressBarClick(event: MouseEvent) {
    const target = event.currentTarget as HTMLElement;
    const clickX = event.offsetX;
    const width = target.offsetWidth;
    const newTime = (clickX / width) * this.duration;
    this.seekTo(newTime);
  }
}

