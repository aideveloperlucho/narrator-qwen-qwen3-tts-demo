import { generateTTS as gradioGenerateTTS, getVoices, getDefaultVoice, getDefaultText } from '../../lib/gradioClient.js';
import { storeJob, updateJob, getJob, generateJobId, generateFilePath } from '../utils/fileStorage.js';
import { writeFile } from 'fs/promises';

/**
 * Job statuses
 */
export const JOB_STATUS = {
  QUEUED: 'queued',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
};

/**
 * Generate TTS audio and track job status
 * @param {string} text - Text to convert to speech
 * @param {string} voice - Voice name
 * @param {string} language - Language setting
 * @returns {Promise<string>} Job ID
 */
export async function generateTTS(text, voice, language) {
  const jobId = generateJobId();

  // Initialize job
  storeJob(jobId, {
    status: JOB_STATUS.QUEUED,
    text,
    voice,
    language,
    progress: 0,
    message: 'TTS generation queued',
  });

  // Start generation asynchronously
  (async () => {
    try {
      updateJob(jobId, {
        status: JOB_STATUS.PROCESSING,
        message: 'Generating audio...',
        progress: 10,
      });

      // Call the underlying TTS client
      const filePath = await gradioGenerateTTS(text, voice, language);

      // Move file to job-specific location
      const jobFilePath = generateFilePath(jobId);
      const { readFile } = await import('fs/promises');
      const fileBuffer = await readFile(filePath);
      await writeFile(jobFilePath, fileBuffer);

      // Update job as completed
      updateJob(jobId, {
        status: JOB_STATUS.COMPLETED,
        filePath: jobFilePath,
        audioUrl: `/api/tts/download/${jobId}`,
        message: 'Audio generated successfully',
        progress: 100,
      });
    } catch (error) {
      // Update job as failed
      updateJob(jobId, {
        status: JOB_STATUS.FAILED,
        error: error.message,
        message: `Generation failed: ${error.message}`,
        progress: 0,
      });
    }
  })();

  return jobId;
}

/**
 * Get job status
 * @param {string} jobId - Job ID
 * @returns {object|null} Job status or null if not found
 */
export function getJobStatus(jobId) {
  return getJob(jobId);
}

/**
 * Get available voices
 * @returns {Promise<object>} Voices information
 */
export async function getVoicesList() {
  const voices = await getVoices();
  const defaultVoice = await getDefaultVoice();
  const defaultLanguage = process.env.DEFAULT_LANGUAGE || 'Auto / 自动';

  return {
    voices,
    defaultVoice,
    defaultLanguage,
  };
}

