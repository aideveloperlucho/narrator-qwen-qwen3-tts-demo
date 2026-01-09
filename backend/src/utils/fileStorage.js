import { randomUUID } from 'crypto';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// In-memory storage for job IDs to file paths
const jobStorage = new Map();

/**
 * Generate a unique job ID
 * @returns {string} Unique UUID
 */
export function generateJobId() {
  return randomUUID();
}

/**
 * Store job information
 * @param {string} jobId - Unique job ID
 * @param {object} jobData - Job data (status, filePath, etc.)
 */
export function storeJob(jobId, jobData) {
  jobStorage.set(jobId, {
    ...jobData,
    createdAt: Date.now(),
  });
}

/**
 * Get job information
 * @param {string} jobId - Unique job ID
 * @returns {object|null} Job data or null if not found
 */
export function getJob(jobId) {
  return jobStorage.get(jobId) || null;
}

/**
 * Update job status
 * @param {string} jobId - Unique job ID
 * @param {object} updates - Fields to update
 */
export function updateJob(jobId, updates) {
  const job = jobStorage.get(jobId);
  if (job) {
    Object.assign(job, updates);
  }
}

/**
 * Get file path for a job ID
 * @param {string} jobId - Unique job ID
 * @returns {string|null} File path or null if not found
 */
export function getFilePath(jobId) {
  const job = getJob(jobId);
  return job?.filePath || null;
}

/**
 * Get temp directory path
 * @returns {string} Path to temp directory
 */
export function getTempDir() {
  return join(process.cwd(), 'temp');
}

/**
 * Generate file path for a job
 * @param {string} jobId - Unique job ID
 * @returns {string} Full file path
 */
export function generateFilePath(jobId) {
  const filename = `tts-${jobId}.wav`;
  return join(getTempDir(), filename);
}

