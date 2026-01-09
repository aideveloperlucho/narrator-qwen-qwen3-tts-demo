import EventSource from 'eventsource';
import { writeFile, readFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Validate TTS_API_URL from environment - it's required
if (!process.env.TTS_API_URL) {
  throw new Error(
    'TTS_API_URL is required in .env file.\n' +
    'Please add TTS_API_URL to your .env file with the HuggingFace Gradio API endpoint URL.\n' +
    'Example:\n' +
    'TTS_API_URL=https://qwen-qwen3-tts-demo.hf.space'
  );
}

const BASE_URL = process.env.TTS_API_URL;

// Validate BASE_URL is a valid URL format
try {
  new URL(BASE_URL);
} catch (error) {
  throw new Error(
    `Invalid TTS_API_URL in .env file: "${BASE_URL}"\n` +
    'TTS_API_URL must be a valid URL (e.g., https://qwen-qwen3-tts-demo.hf.space)'
  );
}

// Load voices from JSON file (will be loaded on first access)
let voices = null;
let defaultVoice = 'Stella / 精品百人-美少女阿月';
let defaultLanguage = 'Auto / 自动';
let defaultText = null;

/**
 * Load voices from JSON file
 * @throws {Error} If DEFAULT_VOICE from .env is invalid
 */
async function loadVoices() {
  if (voices !== null) return; // Already loaded
  
  try {
    const voicesData = await readFile(join(__dirname, 'voices.json'), 'utf-8');
    voices = JSON.parse(voicesData);
    
    // Validate voices array
    if (!Array.isArray(voices) || voices.length === 0) {
      throw new Error('voices.json must contain a non-empty array of voices');
    }
    
    // Get default voice from environment
    const envVoice = process.env.DEFAULT_VOICE;
    defaultLanguage = process.env.DEFAULT_LANGUAGE || 'Auto / 自动';
    
    // Validate DEFAULT_TEXT - it's required
    if (!process.env.DEFAULT_TEXT) {
      throw new Error(
        'DEFAULT_TEXT is required in .env file.\n' +
        'Please add DEFAULT_TEXT to your .env file with the text you want to convert to speech.\n' +
        'Example:\n' +
        'DEFAULT_TEXT=El conflicto fue de naturaleza esencialmente feudal, pues su propósito era resolver quién controlaría las tierras adicionales que los monarcas ingleses habían acumulado desde 1154 en territorios franceses'
      );
    }
    defaultText = process.env.DEFAULT_TEXT;
    
    // If DEFAULT_VOICE is set in .env, validate it strictly
    if (envVoice) {
      if (!voices.includes(envVoice)) {
        const errorMsg = `Invalid DEFAULT_VOICE in .env file: "${envVoice}"\n` +
          `Available voices:\n${voices.map((v, i) => `  ${i + 1}. ${v}`).join('\n')}\n` +
          `Please update your .env file with a valid voice from the list above.`;
        throw new Error(errorMsg);
      }
      defaultVoice = envVoice;
      console.log(`[TTS] Using DEFAULT_VOICE from .env: "${defaultVoice}"`);
    } else {
      // No DEFAULT_VOICE in .env, use fallback (Stella is now at index 39)
      const stellaIndex = voices.indexOf('Stella / 精品百人-美少女阿月');
      defaultVoice = stellaIndex >= 0 ? voices[stellaIndex] : voices[39] || voices[0] || 'Stella / 精品百人-美少女阿月';
      console.warn(`[TTS] No DEFAULT_VOICE set in .env file, using fallback: "${defaultVoice}"`);
      console.warn(`[TTS] To set a default voice, add DEFAULT_VOICE to your .env file`);
    }
    
    console.log(`[TTS] Loaded ${voices.length} voices, default: "${defaultVoice}"`);
    console.log(`[TTS] Default text loaded from .env (${defaultText.length} characters)`);
  } catch (error) {
    // If it's our validation error, re-throw it
    if (error.message.includes('Invalid DEFAULT_VOICE') || 
        error.message.includes('voices.json must contain') ||
        error.message.includes('DEFAULT_TEXT is required')) {
      throw error;
    }
    
    // For other errors (file not found, etc.), use fallback
    console.warn(`[TTS] Could not load voices.json: ${error.message}`);
    console.warn(`[TTS] Using fallback default voice: "${defaultVoice}"`);
    voices = [defaultVoice]; // Fallback to single voice
  }
}

/**
 * Fetch API info to understand what parameters are expected
 */
async function fetchAPIInfo() {
  try {
    const response = await fetch(`${BASE_URL}/gradio_api/info`);
    if (response.ok) {
      const info = await response.json();
      return info;
    }
  } catch (err) {
    console.warn(`[TTS] Could not fetch API info:`, err.message);
  }
  return null;
}

/**
 * Generates TTS audio using HuggingFace Gradio Queue API
 * @param {string} text - The text to convert to speech
 * @param {string} speaker - The speaker name (default: "Stella / 精品百人-美少女阿月")
 * @param {string} language - The language setting (default: "Auto / 自动")
 * @returns {Promise<string>} - Path to the saved audio file
 */
/**
 * Generate a short session hash similar to Gradio's format
 * @returns {string} Short random string
 */
function generateSessionHash() {
  const chars = 'abcdefghijklmnopqrstuvwxyz';
  let result = '';
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Validate if a voice exists in the voices list
 * @param {string} voiceName - The voice name to validate
 * @returns {Promise<boolean>} True if voice exists, false otherwise
 */
export async function validateVoice(voiceName) {
  await loadVoices();
  return voices.includes(voiceName);
}

/**
 * Get list of available voices
 * @returns {Promise<string[]>} Array of voice names
 */
export async function getVoices() {
  await loadVoices();
  return [...voices];
}

/**
 * Get default voice from environment
 * @returns {Promise<string>} Default voice name
 */
export async function getDefaultVoice() {
  await loadVoices();
  return defaultVoice;
}

/**
 * Get default text from environment
 * @returns {Promise<string>} Default text
 */
export async function getDefaultText() {
  await loadVoices();
  return defaultText;
}

/**
 * Generates TTS audio using HuggingFace Gradio Queue API
 * @param {string} text - The text to convert to speech
 * @param {string} speaker - The speaker name (default: from .env or "Stella / 精品百人-美少女阿月")
 * @param {string} language - The language setting (default: from .env or "Auto / 自动")
 * @returns {Promise<string>} - Path to the saved audio file
 */
export async function generateTTS(text, speaker = null, language = null) {
  // Load voices if not already loaded
  await loadVoices();
  
  // Use provided values or defaults from environment
  const selectedSpeaker = speaker || defaultVoice;
  const selectedLanguage = language || defaultLanguage;
  
  // Validate speaker if provided
  if (speaker && !voices.includes(speaker)) {
    const errorMsg = `Invalid speaker: "${speaker}"\n` +
      `Available voices:\n${voices.map((v, i) => `  ${i + 1}. ${v}`).join('\n')}\n` +
      `Please use a valid voice from the list above.`;
    throw new Error(errorMsg);
  }
  
  const sessionHash = generateSessionHash();
  let eventSource = null;

  try {
    console.log(`[TTS] Starting TTS generation for: "${text}"`);
    console.log(`[TTS] Session hash: ${sessionHash}`);

    // Optional: Fetch API info to understand expected parameters
    // const apiInfo = await fetchAPIInfo();
    // if (apiInfo) {
    //   console.log(`[TTS] API Info:`, JSON.stringify(apiInfo, null, 2));
    // }

    // Step 1: Join the queue
    console.log(`[TTS] Joining queue...`);
    
    // Generate trigger_id (typically an incrementing number, using timestamp for uniqueness)
    const triggerId = Date.now() % 1000000; // Use a reasonable range
    console.log(`[TTS] Trigger ID: ${triggerId}`);
    
    const requestPayload = {
      fn_index: 1,
      data: [text, selectedSpeaker, selectedLanguage],
      event_data: null,
      trigger_id: triggerId,
      session_hash: sessionHash,
    };
    
    console.log(`[TTS] Request payload:`, JSON.stringify(requestPayload, null, 2));
    
    const joinResponse = await fetch(
      `${BASE_URL}/gradio_api/queue/join?__theme=system`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': '*/*',
          'Origin': BASE_URL,
          'Referer': `${BASE_URL}/?__theme=system`,
          'Sec-Fetch-Dest': 'empty',
          'Sec-Fetch-Mode': 'cors',
          'Sec-Fetch-Site': 'same-origin',
        },
        body: JSON.stringify(requestPayload),
      }
    );

    if (!joinResponse.ok) {
      throw new Error(
        `Failed to join queue: ${joinResponse.status} ${joinResponse.statusText}`
      );
    }

    const joinData = await joinResponse.json();
    const eventId = joinData.event_id;

    if (!eventId) {
      throw new Error('No event_id received from queue join response');
    }

    console.log(`[TTS] Queue joined successfully. Event ID: ${eventId}`);
    console.log(`[TTS] Listening for events...`);

    // Step 2: Try EventSource first, with polling fallback
    const eventSourceUrl = `${BASE_URL}/gradio_api/queue/data?session_hash=${sessionHash}`;
    
    // Try EventSource with proper headers
    try {
      eventSource = new EventSource(eventSourceUrl, {
        headers: {
          'Accept': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Origin': BASE_URL,
          'Referer': `${BASE_URL}/?__theme=system`,
          'Sec-Fetch-Dest': 'empty',
          'Sec-Fetch-Mode': 'cors',
          'Sec-Fetch-Site': 'same-origin',
        },
      });
    } catch (err) {
      console.warn(`[TTS] Failed to create EventSource, will use polling fallback:`, err.message);
      eventSource = null;
    }

    // Set up timeout (5 minutes max)
    const timeout = setTimeout(() => {
      if (eventSource) {
        eventSource.close();
      }
      reject(new Error('TTS generation timeout after 5 minutes'));
    }, 5 * 60 * 1000);

    // Polling function as fallback
    const pollStatus = async () => {
      try {
        const statusUrl = `${BASE_URL}/gradio_api/queue/status?session_hash=${sessionHash}`;
        const response = await fetch(statusUrl, {
          headers: {
            'Origin': BASE_URL,
            'Referer': `${BASE_URL}/?__theme=system`,
          },
        });
        
        if (!response.ok) {
          return null;
        }
        
        const data = await response.json();
        
        // Find our event by event_id
        if (data.queue && Array.isArray(data.queue)) {
          const ourEvent = data.queue.find(e => e.event_id === eventId);
          if (ourEvent) {
            return ourEvent;
          }
        }
        
        return null;
      } catch (err) {
        console.warn(`[TTS] Polling error:`, err.message);
        return null;
      }
    };

      return new Promise((resolve, reject) => {
      let connectionEstablished = false;
      let pollInterval = null;
      let eventReceived = false;

      // Helper function to process audio data (shared between EventSource and polling)
      const processAudioData = async (audioData) => {
        console.log(`[TTS] Process completed!`);
        console.log(`[TTS] Audio data received, type: ${typeof audioData}`);

        let audioBuffer;
        let audioUrl = null;

        // Handle Gradio FileData object (has url or path property)
        if (typeof audioData === 'object' && audioData !== null) {
          if (audioData.url) {
            audioUrl = audioData.url;
            console.log(`[TTS] Audio URL found in object: ${audioUrl}`);
          } else if (audioData.path) {
            // Construct URL from path if needed
            audioUrl = `${BASE_URL}/gradio_api/file=${audioData.path}`;
            console.log(`[TTS] Audio path found, constructing URL: ${audioUrl}`);
          } else {
            throw new Error('Audio object missing url or path property');
          }
        }
        // Handle base64 encoded audio string
        else if (typeof audioData === 'string' && audioData.startsWith('data:')) {
          console.log(`[TTS] Decoding base64 audio...`);
          
          // Strip the data URI prefix (e.g., "data:audio/wav;base64,")
          const base64Match = audioData.match(/^data:audio\/[^;]+;base64,(.+)$/);
          if (!base64Match) {
            throw new Error('Invalid base64 audio data URI format');
          }
          
          const base64Data = base64Match[1];
          audioBuffer = Buffer.from(base64Data, 'base64');
          
          console.log(`[TTS] Base64 audio decoded, size: ${audioBuffer.length} bytes`);
        }
        // Handle remote URL string
        else if (typeof audioData === 'string' && (audioData.startsWith('http://') || audioData.startsWith('https://'))) {
          audioUrl = audioData;
          console.log(`[TTS] Audio URL string: ${audioUrl}`);
        }
        // Handle plain base64 string (without data URI prefix)
        else if (typeof audioData === 'string') {
          console.log(`[TTS] Decoding plain base64 string...`);
          audioBuffer = Buffer.from(audioData, 'base64');
          console.log(`[TTS] Base64 decoded, size: ${audioBuffer.length} bytes`);
        }
        else {
          throw new Error(`Unsupported audio data format: ${typeof audioData}`);
        }

        // Fetch audio from URL if we have one
        if (audioUrl && !audioBuffer) {
          console.log(`[TTS] Fetching audio from URL: ${audioUrl}`);
          
          const audioResponse = await fetch(audioUrl, {
            headers: {
              'Origin': BASE_URL,
              'Referer': `${BASE_URL}/?__theme=system`,
            },
          });
          
          if (!audioResponse.ok) {
            throw new Error(`Failed to fetch audio: ${audioResponse.status} ${audioResponse.statusText}`);
          }
          
          const arrayBuffer = await audioResponse.arrayBuffer();
          audioBuffer = Buffer.from(arrayBuffer);
          
          console.log(`[TTS] Audio fetched from URL, size: ${audioBuffer.length} bytes`);
        }

        // Save to file
        const timestamp = Date.now();
        const filename = `tts-${timestamp}.wav`;
        const tempDir = join(process.cwd(), 'temp');
        const filePath = join(tempDir, filename);

        console.log(`[TTS] Saving audio to: ${filePath}`);
        await writeFile(filePath, audioBuffer);

        console.log(`[TTS] Audio saved successfully!`);

        return filePath;
      };

      // Polling function as fallback
      const startPolling = () => {
        console.log(`[TTS] Starting polling for event status...`);
        pollInterval = setInterval(async () => {
          try {
            const eventStatus = await pollStatus();
            
            if (eventStatus) {
              // Check if completed
              if (eventStatus.status === 'COMPLETE' || eventStatus.status === 'completed') {
                clearInterval(pollInterval);
                clearTimeout(timeout);
                
                // Process the result
                if (eventStatus.data && eventStatus.data.length > 0) {
                  const filePath = await processAudioData(eventStatus.data[0]);
                  resolve(filePath);
                } else {
                  reject(new Error('Event completed but no data found'));
                }
              } else if (eventStatus.status === 'FAILED' || eventStatus.status === 'error') {
                clearInterval(pollInterval);
                clearTimeout(timeout);
                reject(new Error(`Event failed: ${eventStatus.error || 'Unknown error'}`));
              }
              // Otherwise, keep polling
            }
          } catch (err) {
            clearInterval(pollInterval);
            clearTimeout(timeout);
            reject(err);
          }
        }, 1000); // Poll every second
      };

      if (eventSource) {
        // Handle connection opened
        eventSource.onopen = () => {
          console.log(`[TTS] EventSource connection opened`);
          connectionEstablished = true;
          
          // Set up a check: if no events received after 10 seconds, switch to polling
          setTimeout(() => {
            if (!eventReceived && eventSource && eventSource.readyState === EventSource.OPEN) {
              console.log(`[TTS] No events received after 10 seconds, switching to polling...`);
              if (eventSource) {
                eventSource.close();
              }
              eventSource = null;
              startPolling();
            }
          }, 10000);
        };

        eventSource.onmessage = async (event) => {
        try {
          eventReceived = true;
          
          // Log raw event for debugging
          console.log(`[TTS] Received event:`, event.type, event.data ? event.data.substring(0, 200) : 'no data');
          
          // Parse the message data (may be JSON string)
          let msg;
          try {
            msg = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
          } catch (parseError) {
            console.warn(`[TTS] Failed to parse event data:`, event.data);
            return;
          }

          // Gradio uses 'msg' field for message type, not 'type'
          const msgType = msg.msg || msg.type;
          
          // Log parsed message type for debugging
          console.log(`[TTS] Event msg: ${msgType || 'unknown'}, event_id: ${msg.event_id || 'none'}`);

          // Filter events by event_id (only process events for our request)
          // Note: Some Gradio events might not have event_id, so we'll be lenient
          if (msg.event_id && msg.event_id !== eventId) {
            console.log(`[TTS] Ignoring event for different event_id: ${msg.event_id}`);
            return; // This event is for a different request
          }

          // Handle estimation and process_starts events
          if (msgType === 'estimation') {
            console.log(`[TTS] Queue estimation: rank ${msg.rank || '?'}, queue size: ${msg.queue_size || '?'}, ETA: ${msg.rank_eta || '?'}s`);
            return;
          }

          if (msgType === 'process_starts') {
            console.log(`[TTS] Process started, ETA: ${msg.eta || '?'}s`);
            return;
          }

          // Ignore heartbeat events (but log them)
          if (msgType === 'heartbeat') {
            console.log(`[TTS] Heartbeat received`);
            return;
          }

          // Ignore close_stream events
          if (msgType === 'close_stream') {
            console.log(`[TTS] Stream closed`);
            return;
          }

          // Log progress updates
          if (msgType === 'update' || msgType === 'progress') {
            if (msg.output && msg.output.logs) {
              console.log(`[TTS] Progress:`, msg.output.logs);
            } else if (msg.progress_data) {
              console.log(`[TTS] Progress:`, msg.progress_data);
            }
            return;
          }

          // Handle completion
          if (msgType === 'process_completed') {
            console.log(`[TTS] Process completed! Success: ${msg.success}`);
            console.log(`[TTS] Full message structure:`, JSON.stringify(msg, null, 2));
            
            // Check for errors
            if (msg.success === false || msg.output?.error) {
              // Log full error details including the entire message
              console.error(`[TTS] Error details:`, {
                error: msg.output?.error,
                title: msg.title,
                fullOutput: msg.output,
                fullMessage: msg
              });
              
              // Try to extract a meaningful error message
              let errorMsg = 'Unknown error from server';
              if (msg.output?.error) {
                errorMsg = msg.output.error;
              } else if (msg.title) {
                errorMsg = msg.title;
              } else if (msg.output && typeof msg.output === 'object') {
                // Try to find any error message in the output
                errorMsg = JSON.stringify(msg.output);
              }
              
              throw new Error(`Server error: ${errorMsg}`);
            }

            // Extract audio data
            if (!msg.output || !msg.output.data || !Array.isArray(msg.output.data)) {
              console.error(`[TTS] Invalid output structure:`, msg.output);
              throw new Error('Invalid output format: missing data array');
            }

            const audioData = msg.output.data[0];
            
            if (!audioData) {
              throw new Error('No audio data found in output');
            }

            // Clear timeout
            clearTimeout(timeout);

            // Close EventSource
            if (eventSource) {
              eventSource.close();
            }

            // Process and save audio using helper function
            const filePath = await processAudioData(audioData);
            resolve(filePath);
          }

          // Handle errors from the server
          if (msgType === 'process_error' || msgType === 'error') {
            const errorMsg = msg.output?.error || msg.error || msg.title || 'Unknown error from server';
            throw new Error(`Server error: ${errorMsg}`);
          }
        } catch (error) {
          clearTimeout(timeout);
          if (eventSource) {
            eventSource.close();
          }
          reject(error);
        }
      };

        eventSource.onerror = (error) => {
          // Check if connection is closed
          if (eventSource.readyState === EventSource.CLOSED) {
            console.error(`[TTS] EventSource connection closed`);
            
            // If connection was never established, fall back to polling
            if (!connectionEstablished) {
              console.log(`[TTS] EventSource failed, switching to polling mode...`);
              if (eventSource) {
                eventSource.close();
              }
              eventSource = null;
              startPolling();
              return;
            }
            
            // If connection was established but then closed, wait a bit before rejecting
            // (might be reconnecting)
            setTimeout(() => {
              if (eventSource && eventSource.readyState === EventSource.CLOSED) {
                console.log(`[TTS] EventSource closed, switching to polling mode...`);
                if (eventSource) {
                  eventSource.close();
                }
                eventSource = null;
                startPolling();
              }
            }, 2000);
            return;
          } else if (eventSource.readyState === EventSource.CONNECTING) {
            console.warn(`[TTS] EventSource reconnecting...`);
            return;
          }
          
          console.error(`[TTS] EventSource error:`, error);
          console.error(`[TTS] ReadyState: ${eventSource.readyState}`);
        };
      } else {
        // No EventSource, use polling immediately
        startPolling();
      }

    });
  } catch (error) {
    // Ensure EventSource is closed on any error
    if (eventSource) {
      eventSource.close();
    }

    console.error(`[TTS] Error during TTS generation:`, error.message);
    throw error;
  }
}
