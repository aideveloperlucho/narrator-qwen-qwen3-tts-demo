import { Component } from '@angular/core';
import { TTSGeneratorComponent } from './components/tts-generator/tts-generator.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [TTSGeneratorComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'TTS Generator';
}
