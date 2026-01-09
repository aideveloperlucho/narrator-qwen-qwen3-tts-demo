export interface TTSResponse {
  id: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  message?: string;
  progress?: number;
  audioUrl?: string;
  duration?: number;
  error?: string;
}

