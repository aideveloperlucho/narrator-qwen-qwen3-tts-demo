import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, interval, of } from 'rxjs';
import { switchMap, takeWhile, catchError, map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { TTSRequest } from '../models/tts-request.model';
import { TTSResponse } from '../models/tts-response.model';
import { VoiceList } from '../models/voice.model';

@Injectable({
  providedIn: 'root'
})
export class TTSService {
  private apiUrl = `${environment.apiUrl}/api/tts`;

  constructor(private http: HttpClient) {}

  /**
   * Generate TTS audio
   */
  generateTTS(request: TTSRequest): Observable<TTSResponse> {
    return this.http.post<TTSResponse>(`${this.apiUrl}/generate`, request);
  }

  /**
   * Get TTS generation status
   */
  getStatus(id: string): Observable<TTSResponse> {
    return this.http.get<TTSResponse>(`${this.apiUrl}/status/${id}`);
  }

  /**
   * Get available voices
   */
  getVoices(): Observable<VoiceList> {
    return this.http.get<VoiceList>(`${this.apiUrl}/voices`);
  }

  /**
   * Download audio file as Blob
   */
  downloadAudio(id: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/download/${id}`, {
      responseType: 'blob'
    });
  }

  /**
   * Poll for status updates until completed or failed
   */
  pollStatus(id: string): Observable<TTSResponse> {
    return interval(1000).pipe(
      switchMap(() => this.getStatus(id)),
      takeWhile((response: TTSResponse) => 
        response.status === 'queued' || response.status === 'processing',
        true // inclusive - include the last value that fails the predicate
      ),
      catchError(error => {
        console.error('Error polling status:', error);
        return of({
          id,
          status: 'failed',
          error: error.message || 'Unknown error'
        } as TTSResponse);
      })
    );
  }
}

