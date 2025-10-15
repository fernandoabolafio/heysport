# HeySport API

Backend API server for the HeySport application, built with [Hono](https://hono.dev/) and [Bun](https://bun.sh/).

## Features

- Audio file upload to Tigris object storage (M4A format)
- Audio transcription using OpenAI Whisper API via [Vercel AI SDK](https://sdk.vercel.ai/)
- AI-powered voice assistant with text-to-speech responses
- Cursor Background Agent integration for voice-controlled coding tasks
- S3-compatible storage integration (Tigris)
- CORS enabled for mobile app integration
- TypeScript support

## Prerequisites

- [Bun](https://bun.sh/) runtime installed
- OpenAI API key (for transcription and AI response features)
- Cursor API key (optional, for Background Agent integration)
- Tigris account and bucket (for audio file storage)

## Setup

1. **Install dependencies** (from project root):
   ```bash
   pnpm install
   ```

2. **Configure environment variables**:
   Create a `.env` file in the `apps/api` directory:
   ```bash
   # OpenAI Configuration
   OPENAI_API_KEY=your_openai_api_key_here
   
   # Cursor Background Agent Configuration (optional)
   CURSOR_API_KEY=your_cursor_api_key_here
   
   # Tigris/S3 Configuration
   AWS_ACCESS_KEY_ID=your_tigris_access_key
   AWS_SECRET_ACCESS_KEY=your_tigris_secret_key
   TIGRIS_BUCKET_NAME=heysport-audio
   TIGRIS_ENDPOINT=https://fly.storage.tigris.dev
   TIGRIS_PUBLIC_URL=https://fly.storage.tigris.dev
   
   # Server Configuration
   PORT=3001
   ```

3. **Set up OpenAI API key**:
   - Go to [OpenAI Platform](https://platform.openai.com/)
   - Sign up or log in
   - Navigate to API keys section
   - Create a new API key

4. **Set up Tigris Storage**:
   - Go to [Tigris](https://www.tigrisdata.com/) or use Fly.io's Tigris integration
   - Create a new bucket (e.g., `heysport-audio`)
   - Set bucket to public or configure appropriate access policies
   - Get your access key and secret key
   - Update the `.env` file with your credentials

5. **Set up Cursor API key** (optional, for Background Agent features):
   - Go to [Cursor Settings](https://cursor.com/settings)
   - Navigate to the API Keys section
   - Create a new API key
   - Update the `.env` file with your Cursor API key
   - Note: Without this key, voice-controlled coding features will not be available

## Development

Start the development server with auto-reload:

```bash
# From project root
pnpm --filter @repo/api dev

# Or from apps/api directory
bun run dev
```

The server will start on `http://localhost:3001`

## API Endpoints

### Health Check
```
GET /
```
Returns API status.

### Upload Audio
```
POST /api/audio/upload
Content-Type: multipart/form-data

Body:
- audio: File (M4A format)
```
Uploads and saves an audio file.

### Transcribe Audio
```
POST /api/audio/transcribe
Content-Type: multipart/form-data

Body:
- audio: File (M4A format)
```
Transcribes audio to text using OpenAI Whisper, generates an AI response, and converts it to speech.

**Features:**
- Transcribes audio using OpenAI Whisper
- Generates AI responses using GPT-4
- Converts AI responses to speech using OpenAI TTS
- Can launch Cursor Background Agents for coding tasks when requested

**AI Capabilities:**
- Answers questions via voice
- Can launch Cursor Background Agents to perform coding tasks
- Example: "Add a dark mode toggle to the app" will launch a background agent

Response:
```json
{
  "success": true,
  "message": "Audio transcribed and response generated successfully",
  "data": {
    "transcript": "transcribed text...",
    "aiResponse": "AI response text...",
    "language": "en",
    "durationInSeconds": 5.2,
    "audioUrl": "path/to/response.mp3",
    "audioBase64": "base64_encoded_audio_data",
    "audioMimeType": "audio/mpeg"
  }
}
```

## Architecture

- **Framework**: Hono (lightweight web framework)
- **Runtime**: Bun (fast JavaScript runtime)
- **AI**: Vercel AI SDK with OpenAI Whisper
- **File Storage**: Tigris object storage (S3-compatible)
- **Cloud Storage**: AWS S3 SDK for Tigris integration

## How it Works

### Audio Transcription and AI Response Flow

1. Mobile app records audio in M4A format
2. Audio file is uploaded to the API via multipart/form-data
3. API saves the file locally and converts it to MP3
4. The audio is transcribed using OpenAI Whisper via the Vercel AI SDK
5. The transcript is sent to GPT-4 for processing
6. If the user requests a coding task, GPT-4 can use the Cursor Background Agent tool to launch an agent
7. GPT-4 generates a text response
8. The response is converted to speech using OpenAI TTS
9. The transcription, AI response, and audio are returned to the mobile app

### Cursor Background Agent Integration

When users make voice requests like:
- "Add a README file to the project"
- "Fix the bug in the authentication flow"
- "Implement dark mode for the mobile app"

The AI will automatically:
1. Detect that this is a coding task
2. Call the `launchCursorAgent` tool
3. Send the task to the Cursor Background Agents API
4. The agent will work on the heysport repository
5. Return the agent ID and status to the user

## Notes

- Audio files are accepted in M4A format (native iOS recording format)
- The Whisper API supports multiple audio formats including M4A, MP3, WAV, etc.
- Files are stored permanently in Tigris (consider implementing cleanup/expiry policies)
- The public URL allows Whisper API to download the file directly

