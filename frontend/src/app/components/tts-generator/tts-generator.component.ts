import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TTSService } from '../../services/tts.service';
import { TTSResponse } from '../../models/tts-response.model';
import { VoiceList } from '../../models/voice.model';
import { Subscription, firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ProgressIndicatorComponent } from '../progress-indicator/progress-indicator.component';
import { AudioPlayerComponent } from '../audio-player/audio-player.component';

@Component({
  selector: 'app-tts-generator',
  standalone: true,
  imports: [CommonModule, FormsModule, ProgressIndicatorComponent, AudioPlayerComponent],
  templateUrl: './tts-generator.component.html',
  styleUrls: ['./tts-generator.component.scss']
})
export class TTSGeneratorComponent implements OnInit, OnDestroy {
  text: string = '';
  selectedVoice: string = '';
  selectedLanguage: string = 'Auto / 自动';
  voices: string[] = [];
  defaultVoice: string = '';
  defaultLanguage: string = 'Auto / 自动';
  
  isGenerating = false;
  currentJob?: TTSResponse;
  audioUrl?: string;
  errorMessage?: string;
  
  private statusSubscription?: Subscription;
  private pollSubscription?: Subscription;

  constructor(private ttsService: TTSService) {}

  ngOnInit() {
    this.loadVoices();
  }

  ngOnDestroy() {
    if (this.statusSubscription) {
      this.statusSubscription.unsubscribe();
    }
    if (this.pollSubscription) {
      this.pollSubscription.unsubscribe();
    }
  }

  async loadVoices() {
    try {
      const voiceList: VoiceList = await firstValueFrom(this.ttsService.getVoices());
      this.voices = voiceList.voices;
      this.defaultVoice = voiceList.defaultVoice;
      this.defaultLanguage = voiceList.defaultLanguage;
      this.selectedVoice = this.defaultVoice;
      this.selectedLanguage = this.defaultLanguage;
    } catch (error: any) {
      console.error('Error loading voices:', error);
      this.errorMessage = 'Failed to load voices: ' + (error.message || 'Unknown error');
    }
  }

  async generate() {
    if (!this.text.trim()) {
      this.errorMessage = 'Please enter text to convert to speech';
      return;
    }

    this.isGenerating = true;
    this.errorMessage = undefined;
    this.audioUrl = undefined;
    this.currentJob = undefined;

    try {
      // Start generation
      const response: TTSResponse = await firstValueFrom(this.ttsService.generateTTS({
        text: this.text,
        voice: this.selectedVoice || undefined,
        language: this.selectedLanguage || undefined
      }));

      this.currentJob = response;

      // Poll for status updates
      this.pollSubscription = this.ttsService.pollStatus(response.id).subscribe(
        (status: TTSResponse) => {
          this.currentJob = status;
          
          if (status.status === 'completed' && status.audioUrl) {
            this.isGenerating = false;
            // Construct full URL
            this.audioUrl = `${environment.apiUrl}${status.audioUrl}`;
            if (this.pollSubscription) {
              this.pollSubscription.unsubscribe();
            }
          } else if (status.status === 'failed') {
            this.isGenerating = false;
            this.errorMessage = status.error || 'Generation failed';
            if (this.pollSubscription) {
              this.pollSubscription.unsubscribe();
            }
          }
        },
        (error) => {
          this.isGenerating = false;
          this.errorMessage = 'Error checking status: ' + (error.message || 'Unknown error');
          if (this.pollSubscription) {
            this.pollSubscription.unsubscribe();
          }
        }
      );
    } catch (error: any) {
      this.isGenerating = false;
      this.errorMessage = 'Error generating audio: ' + (error.message || 'Unknown error');
      console.error('Error generating TTS:', error);
    }
  }

  getProgress(): number {
    return this.currentJob?.progress || 0;
  }

  getStatusMessage(): string {
    return this.currentJob?.message || 'Initializing...';
  }
}

