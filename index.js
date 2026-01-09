import { generateTTS, getVoices, getDefaultVoice, getDefaultText } from './gradioClient.js';

async function main() {
  try {
    console.log('='.repeat(50));
    console.log('HuggingFace Gradio TTS Client');
    console.log('='.repeat(50));
    console.log('');

    // Show available voices and default
    const voices = await getVoices();
    const defaultVoice = await getDefaultVoice();
    const defaultText = await getDefaultText();
    console.log(`Available voices: ${voices.length}`);
    console.log(`Default voice: "${defaultVoice}"`);
    console.log(`Default text: "${defaultText.substring(0, 50)}..." (${defaultText.length} characters)`);
    console.log('');

    console.log(`Generating TTS with default voice: "${defaultVoice}"`);
    const filePath = await generateTTS(defaultText);

    console.log('');
    console.log('='.repeat(50));
    console.log('SUCCESS!');
    console.log(`Audio saved to: ${filePath}`);
    console.log('='.repeat(50));

    process.exit(0);
  } catch (error) {
    console.error('');
    console.error('='.repeat(50));
    console.error('ERROR!');
    console.error(`Error: ${error.message}`);
    if (error.stack) {
      console.error('');
      console.error('Stack trace:');
      console.error(error.stack);
    }
    console.error('='.repeat(50));

    process.exit(1);
  }
}

main();
