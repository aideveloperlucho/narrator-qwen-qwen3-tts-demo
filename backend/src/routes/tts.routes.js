import express from 'express';
import {
  generateAudio,
  getStatus,
  getVoices,
  downloadAudio,
} from '../controllers/tts.controller.js';

const router = express.Router();

/**
 * @route   POST /api/tts/generate
 * @desc    Generate TTS audio
 * @access  Public
 * @body    { text: string, voice?: string, language?: string }
 */
router.post('/generate', generateAudio);

/**
 * @route   GET /api/tts/status/:id
 * @desc    Get TTS generation status
 * @access  Public
 */
router.get('/status/:id', getStatus);

/**
 * @route   GET /api/tts/voices
 * @desc    Get available voices
 * @access  Public
 */
router.get('/voices', getVoices);

/**
 * @route   GET /api/tts/download/:id
 * @desc    Download generated audio file
 * @access  Public
 */
router.get('/download/:id', downloadAudio);

export default router;

