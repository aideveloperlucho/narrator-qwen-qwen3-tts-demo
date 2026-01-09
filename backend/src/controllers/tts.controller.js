import { generateTTS, getJobStatus, getVoicesList } from '../services/tts.service.js';
import { getFilePath } from '../utils/fileStorage.js';
import { readFile, stat } from 'fs/promises';

/**
 * Generate TTS audio
 * POST /api/tts/generate
 */
export async function generateAudio(req, res, next) {
  try {
    const { text, voice, language } = req.body;

    // Validate input
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({
        error: true,
        message: 'Text is required and must be a non-empty string',
      });
    }

    // Generate TTS (async, returns job ID immediately)
    const jobId = await generateTTS(text, voice || null, language || null);

    res.status(202).json({
      id: jobId,
      status: 'queued',
      message: 'TTS generation started',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get TTS generation status
 * GET /api/tts/status/:id
 */
export async function getStatus(req, res, next) {
  try {
    const { id } = req.params;

    const job = getJobStatus(id);

    if (!job) {
      return res.status(404).json({
        error: true,
        message: 'Job not found',
      });
    }

    // Return job status
    const response = {
      id,
      status: job.status,
      message: job.message,
      progress: job.progress || 0,
    };

    if (job.status === 'completed' && job.audioUrl) {
      response.audioUrl = job.audioUrl;
      response.duration = job.duration || null;
    }

    if (job.status === 'failed' && job.error) {
      response.error = job.error;
    }

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * Get available voices
 * GET /api/tts/voices
 */
export async function getVoices(req, res, next) {
  try {
    const voicesData = await getVoicesList();
    res.json(voicesData);
  } catch (error) {
    next(error);
  }
}

/**
 * Download generated audio file
 * GET /api/tts/download/:id
 */
export async function downloadAudio(req, res, next) {
  try {
    const { id } = req.params;

    const job = getJobStatus(id);

    if (!job) {
      return res.status(404).json({
        error: true,
        message: 'Job not found',
      });
    }

    if (job.status !== 'completed') {
      return res.status(400).json({
        error: true,
        message: `Job is not completed. Current status: ${job.status}`,
      });
    }

    const filePath = getFilePath(id);

    if (!filePath) {
      return res.status(404).json({
        error: true,
        message: 'Audio file not found',
      });
    }

    // Check if file exists
    try {
      await stat(filePath);
    } catch (fileError) {
      // File doesn't exist or is inaccessible
      return res.status(404).json({
        error: true,
        message: 'Audio file not found on disk',
      });
    }

    // Set headers for file download
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Content-Disposition', `attachment; filename="tts-${id}.wav"`);

    // Stream file
    const fileBuffer = await readFile(filePath);
    res.send(fileBuffer);
  } catch (error) {
    next(error);
  }
}

