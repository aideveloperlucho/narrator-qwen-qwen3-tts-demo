# TTS Generate Audio - Full-Stack Application

A full-stack Text-to-Speech application with an Angular frontend and Express.js REST API backend. The backend interacts with the HuggingFace Gradio Queue API (Qwen3-TTS) to generate audio files.

## Project Structure

```
.
├── backend/                    # Express.js REST API server
│   ├── src/
│   │   ├── routes/            # API routes
│   │   ├── controllers/       # Route controllers
│   │   ├── services/          # Business logic
│   │   ├── middleware/        # Express middleware
│   │   ├── utils/             # Utility functions
│   │   └── server.js          # Express app entry point
│   ├── lib/                   # Existing TTS client code
│   │   ├── gradioClient.js   # TTS client
│   │   └── voices.json       # Voice list
│   ├── temp/                  # Audio file storage
│   ├── package.json
│   └── .env                   # Backend environment variables
│
├── frontend/                   # Angular 18 application
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/
│   │   │   │   ├── tts-generator/      # Main TTS component
│   │   │   │   ├── audio-player/       # Audio player component
│   │   │   │   └── progress-indicator/ # Progress component
│   │   │   ├── services/               # Angular services
│   │   │   ├── models/                 # TypeScript models
│   │   │   └── app.component.ts
│   │   ├── environments/
│   │   └── main.ts
│   └── package.json
│
├── .gitignore
└── README.md
```

## Prerequisites

- **Node.js**: >=18.0.0 (for backend)
- **Node.js**: >=18.0.0 or >=20.18.0 (for frontend - Angular 18)
- **npm**: >=8.0.0

## Quick Start

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create `.env` file:
   ```bash
   cp .env.example .env
   ```

4. Edit `.env` and configure:
   - `TTS_API_URL` (required): The HuggingFace Gradio API endpoint
   - `DEFAULT_TEXT` (required): Default text for TTS generation
   - `DEFAULT_VOICE` (optional): Default voice name (must match voices.json)
   - `DEFAULT_LANGUAGE` (optional): Default language setting
   - `PORT` (optional): Backend server port (default: 3000)
   - `CORS_ORIGIN` (optional): Frontend URL for CORS (default: http://localhost:4200)

5. Start the backend server:
   ```bash
   npm start
   # or for development with auto-reload:
   npm run dev
   ```

   The backend will be available at `http://localhost:3000`

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Update `frontend/src/environments/environment.ts` if needed:
   ```typescript
   export const environment = {
     production: false,
     apiUrl: 'http://localhost:3000'  // Backend API URL
   };
   ```

4. Start the Angular development server:
   ```bash
   npm start
   # or
   ng serve
   ```

   The frontend will be available at `http://localhost:4200`

## API Endpoints

### Backend REST API

Base URL: `http://localhost:3000/api/tts`

#### POST `/api/tts/generate`

Generate TTS audio.

**Request Body:**
```json
{
  "text": "Text to convert to speech",
  "voice": "Stella / 精品百人-美少女阿月",  // Optional
  "language": "Auto / 自动"  // Optional
}
```

**Response (202 Accepted):**
```json
{
  "id": "uuid-here",
  "status": "queued",
  "message": "TTS generation started"
}
```

#### GET `/api/tts/status/:id`

Get TTS generation status.

**Response (200 OK):**
```json
{
  "id": "uuid-here",
  "status": "processing",
  "progress": 45,
  "message": "Generating audio..."
}
```

**Response (200 OK) - Completed:**
```json
{
  "id": "uuid-here",
  "status": "completed",
  "audioUrl": "/api/tts/download/uuid-here",
  "duration": 17.5,
  "progress": 100,
  "message": "Audio generated successfully"
}
```

#### GET `/api/tts/voices`

Get list of available voices.

**Response (200 OK):**
```json
{
  "voices": ["Stella / 精品百人-美少女阿月", ...],
  "defaultVoice": "Stella / 精品百人-美少女阿月",
  "defaultLanguage": "Auto / 自动"
}
```

#### GET `/api/tts/download/:id`

Download generated audio file.

**Response:** Audio file (WAV format)

### Health Check

#### GET `/health`

Check backend server health.

**Response (200 OK):**
```json
{
  "status": "ok",
  "timestamp": "2026-01-08T17:46:58.000Z"
}
```

## Frontend Features

### TTS Generator Component

- Text input area for TTS text
- Voice selector dropdown (populated from API)
- Language selector dropdown
- Generate button
- Error handling and display
- Progress indicator during generation

### Audio Player Component

- Waveform visualization
- Playback controls (play, pause, rewind, fast-forward)
- Playback speed control (1x, 1.5x, 2x)
- Volume control
- Progress bar with seek functionality
- Duration display (current time / total time)
- Download button

### Progress Indicator Component

- Real-time progress bar
- Status messages
- Percentage display
- Automatic polling for status updates

## Configuration

### Backend Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `TTS_API_URL` | Yes | - | HuggingFace Gradio API endpoint URL |
| `DEFAULT_TEXT` | Yes | - | Default text for TTS generation |
| `DEFAULT_VOICE` | No | Fallback | Default voice name (must be in voices.json) |
| `DEFAULT_LANGUAGE` | No | `Auto / 自动` | Default language setting |
| `PORT` | No | `3000` | Backend server port |
| `CORS_ORIGIN` | No | `http://localhost:4200` | Frontend URL for CORS |

### Frontend Environment Variables

| Variable | Description |
|----------|-------------|
| `apiUrl` | Backend API URL (default: `http://localhost:3000`) |

## Voice Validation

The backend validates that:
- `DEFAULT_VOICE` from `.env` exists in `voices.json`
- Voice names provided in API requests exist in `voices.json`

If validation fails, the backend will return an error with a list of available voices.

## Development Workflow

### Backend Development

```bash
cd backend
npm install
npm run dev  # Starts with auto-reload (Node.js --watch)
```

### Frontend Development

```bash
cd frontend
npm install
ng serve  # Angular dev server with hot reload
```

### Production Build

**Backend:**
```bash
cd backend
npm install --production
npm start
```

**Frontend:**
```bash
cd frontend
npm install
ng build --configuration production
# Output will be in frontend/dist/
```

## Troubleshooting

### Backend Issues

1. **TTS_API_URL validation error**:
   - Ensure `.env` file exists in `backend/` directory
   - Verify `TTS_API_URL` is a valid URL

2. **DEFAULT_TEXT validation error**:
   - Ensure `DEFAULT_TEXT` is set in `.env`
   - Text cannot be empty

3. **Invalid DEFAULT_VOICE error**:
   - Check that the voice name exactly matches one in `backend/lib/voices.json`
   - Voice names are case-sensitive

4. **CORS errors**:
   - Ensure `CORS_ORIGIN` in `.env` matches the frontend URL
   - Default is `http://localhost:4200`

### Frontend Issues

1. **API connection errors**:
   - Verify backend is running on `http://localhost:3000`
   - Check `environment.ts` has correct `apiUrl`
   - Ensure CORS is configured correctly in backend

2. **Audio playback issues**:
   - Check browser console for errors
   - Verify audio file is downloaded correctly
   - Try different browser if issues persist

## Architecture Flow

```
User (Angular Frontend)
  ↓
1. Enter text, select voice/language
  ↓
2. POST /api/tts/generate
  ↓
Express REST API (Backend)
  ↓
3. Create job ID, queue TTS generation
  ↓
4. Call TTS Client Service
  ↓
5. Join Gradio Queue API
  ↓
6. Listen to Server-Sent Events
  ↓
7. Receive audio URL
  ↓
8. Download and save audio file
  ↓
9. Update job status
  ↓
10. Frontend polls GET /api/tts/status/:id
  ↓
11. Display audio player when completed
  ↓
12. User can play/download audio
```

## Technologies Used

### Backend
- **Node.js** 18+
- **Express.js** - REST API framework
- **EventSource** - Server-Sent Events client
- **dotenv** - Environment variable management

### Frontend
- **Angular** 18 - Frontend framework
- **TypeScript** - Type-safe JavaScript
- **RxJS** - Reactive programming
- **HttpClient** - HTTP client for API calls

## License

MIT
