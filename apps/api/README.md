# HeySport API

Backend API server for the HeySport application, built with [Hono](https://hono.dev/) and [Bun](https://bun.sh/).

## Features

- Audio file upload to Tigris object storage (M4A format)
- Audio transcription using OpenAI Whisper API via [Vercel AI SDK](https://sdk.vercel.ai/)
- S3-compatible storage integration (Tigris)
- CORS enabled for mobile app integration
- TypeScript support

## Prerequisites

- [Bun](https://bun.sh/) runtime installed
- OpenAI API key (for transcription features)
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
Transcribes audio to text using OpenAI Whisper.

Response:
```json
{
  "success": true,
  "message": "Audio transcribed successfully",
  "data": {
    "transcript": "transcribed text...",
    "language": "en",
    "durationInSeconds": 5.2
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

1. Mobile app records audio in M4A format
2. Audio file is uploaded to the API via multipart/form-data
3. API uploads the file to Tigris object storage
4. A public URL is generated for the uploaded file
5. The URL is passed to OpenAI Whisper via the Vercel AI SDK
6. Transcription is returned to the mobile app

## Notes

- Audio files are accepted in M4A format (native iOS recording format)
- The Whisper API supports multiple audio formats including M4A, MP3, WAV, etc.
- Files are stored permanently in Tigris (consider implementing cleanup/expiry policies)
- The public URL allows Whisper API to download the file directly

