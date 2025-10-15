import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { User, ApiResponse } from '@repo/types';
import fs from 'fs';
import { readFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { experimental_transcribe as transcribe, generateText, experimental_generateSpeech as generateSpeech, tool, stepCountIs } from 'ai';
import { openai } from '@ai-sdk/openai';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = new Hono();

// Cursor API types
interface CursorAgentResponse {
  id: string;
  status: string;
  [key: string]: unknown;
}

// Set ffmpeg path
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

// Ensure uploads directory exists (for local fallback)
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('📁 Created uploads directory');
}

// Helper function to convert M4A to MP3
const convertToMp3 = (inputPath: string, outputPath: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .toFormat('mp3')
      .audioBitrate('128k')
      .on('end', () => {
        console.log(`✅ Converted to MP3: ${outputPath}`);
        resolve();
      })
      .on('error', (err) => {
        console.error('❌ FFmpeg conversion error:', err);
        reject(err);
      })
      .save(outputPath);
  });
};



// Enable CORS for all routes
app.use('/*', cors());

// Health check endpoint
app.get('/', (c) => {
  return c.json<ApiResponse>({
    success: true,
    message: 'HeySport API is running!',
  });
});


// Example API endpoint using shared types
app.get('/api/users/:id', (c) => {
  const id = c.req.param('id');
  
  // Example user data
  const user: User = {
    id,
    email: 'user@heysport.com',
    name: 'John Doe',
    createdAt: new Date(),
  };

  return c.json<ApiResponse<User>>({
    success: true,
    data: user,
  });
});

// Example POST endpoint
app.post('/api/users', async (c) => {
  const body = await c.req.json();
  
  const newUser: User = {
    id: Math.random().toString(36).substring(7),
    email: body.email,
    name: body.name,
    createdAt: new Date(),
  };

  return c.json<ApiResponse<User>>({
    success: true,
    data: newUser,
    message: 'User created successfully',
  }, 201);
});

// Audio upload endpoint
app.post('/api/audio/upload', async (c) => {
  try {
    const formData = await c.req.formData();
    const audioFile = formData.get('audio') as File;

    if (!audioFile) {
      return c.json<ApiResponse>({
        success: false,
        message: 'No audio file provided',
      }, 400);
    }

    // Generate unique filename
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const originalName = audioFile.name || 'recording.m4a';
    const ext = path.extname(originalName);
    const baseName = path.basename(originalName, ext);
    
    // Save the uploaded file (keep original format - M4A works with Whisper API)
    const filePath = path.join(uploadsDir, `${baseName}-${timestamp}${ext}`);
    
    // Write the uploaded file
    const arrayBuffer = await audioFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    fs.writeFileSync(filePath, buffer);

    console.log(`✅ Audio file saved: ${filePath}`);

    return c.json<ApiResponse>({
      success: true,
      message: 'Audio file uploaded successfully',
      data: {
        filename: path.basename(filePath),
        path: filePath,
        size: fs.statSync(filePath).size,
      },
    }, 201);
  } catch (error) {
    console.error('Upload error:', error);
    return c.json<ApiResponse>({
      success: false,
      message: 'Failed to upload audio file',
      data: { error: (error as Error).message },
    }, 500);
  }
});

// Transcription endpoint
app.post('/api/audio/transcribe', async (c) => {
  try {
    const formData = await c.req.formData();
    const audioFile = formData.get('audio') as File;

    console.log('🎙️ Audio file:', audioFile);

    if (!audioFile) {
      return c.json<ApiResponse>({
        success: false,
        message: 'No audio file provided',
      }, 400);
    }

    // Check for OpenAI API key
    if (!process.env.OPENAI_API_KEY) {
      return c.json<ApiResponse>({
        success: false,
        message: 'OpenAI API key not configured',
      }, 500);
    }

    console.log('🎙️ Starting transcription...');

    // Generate unique filename with correct extension
    // const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    // const originalName = audioFile.name || 'recording.m4a';
    // const ext = path.extname(originalName) || '.m4a';
    // const s3Key = `audio/${timestamp}${ext}`;
    
    // // Convert file to buffer
    // const arrayBuffer = await audioFile.arrayBuffer();
    // const buffer = Buffer.from(arrayBuffer);

     // Generate unique filename
     const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
     const originalName = audioFile.name || 'recording.m4a';
     const ext = path.extname(originalName);
     const baseName = path.basename(originalName, ext);
     
     // Save the uploaded file (keep original format - M4A works with Whisper API)
     const filePath = path.join(uploadsDir, `${baseName}-${timestamp}${ext}`);
     
     // Write the uploaded file
     const arrayBuffer = await audioFile.arrayBuffer();
     const buffer = Buffer.from(arrayBuffer);
     fs.writeFileSync(filePath, buffer);
 
     console.log(`✅ Audio file saved: ${filePath}`);

    // Convert M4A to MP3 for better compatibility with Whisper API
    const mp3Path = filePath.replace(/\.[^.]+$/, '.mp3');
    console.log(`🔄 Converting to MP3: ${mp3Path}`);
    
    await convertToMp3(filePath, mp3Path);
    
    // Transcribe the MP3 file using AI SDK
    const mp3Buffer = await readFile(mp3Path);
    
    const { text: transcript, language, durationInSeconds } = await transcribe({
      model: openai.transcription('whisper-1'),
      audio: mp3Buffer,
    });

    console.log('✅ Transcription complete:', transcript);

    // Generate AI response
    console.log('🤖 Generating AI response...');
    const { text: aiResponse } = await generateText({
      model: openai('gpt-4.1-2025-04-14'),
      system: 'You are a helpful assistant called "Sport". You can launch Cursor Background Agents to perform coding tasks in the heysport repository when users ask you to modify code, add features, or fix bugs.',
      prompt: transcript,
      stopWhen: stepCountIs(5),
      tools: {
        launchCursorAgent: tool({
          description: 'Launch a Cursor Background Agent to perform coding tasks in the heysport repository',
          inputSchema: z.object({
            prompt: z.string().describe('The coding task to assign to the background agent'),
          }),
          execute: async ({ prompt }) => {
            const apiKey = process.env.CURSOR_API_KEY;
            if (!apiKey) {
              throw new Error('CURSOR_API_KEY not configured');
            }
            
            console.log('🚀 Launching Cursor Background Agent...');
            console.log('📝 Task:', prompt);
            
            const response = await fetch('https://api.cursor.com/v0/agents', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                prompt: { text: prompt },
                source: {
                  repository: 'https://github.com/fernandoabolafio/heysport',
                  ref: 'main',
                },
              }),
            });
            
            if (!response.ok) {
              const errorText = await response.text();
              console.error('❌ Cursor API error:', errorText);
              throw new Error(`Cursor API error: ${response.status} - ${errorText}`);
            }
            
            const result = await response.json() as CursorAgentResponse;
            
            console.log('✅ Background agent launched:', result.id);
            
            return {
              agentId: result.id,
              status: result.status,
              message: `Background agent launched successfully with ID: ${result.id}`,
            };
          },
        }),
      },
    });

    console.log('✅ AI response generated:', aiResponse);

    // Generate speech from AI response
    console.log('🔊 Generating speech...');
    const { audio } = await generateSpeech({
      model: openai.speech('tts-1'),
      text: aiResponse,
      voice: 'nova',
    });

    console.log('✅ Speech generated');

    // store the speech in a file
    fs.writeFileSync(path.join(uploadsDir, `${baseName}-${timestamp}.mp3`), audio.base64);
    console.log(`✅ Speech file saved: ${path.join(uploadsDir, `${baseName}-${timestamp}.mp3`)}`);

    return c.json<ApiResponse>({
      success: true,
      message: 'Audio transcribed and response generated successfully',
      data: {
        transcript,
        aiResponse,
        language,
        durationInSeconds,
        audioUrl: mp3Path,
        audioBase64: audio.base64,
        audioMimeType: 'audio/mpeg', // OpenAI TTS-1 returns MP3
      },
    }, 200);
  } catch (error) {
    console.error('Transcription error:', error);
    
    return c.json<ApiResponse>({
      success: false,
      message: 'Failed to transcribe audio',
      data: { error: (error as Error).message },
    }, 500);
  }
});

const port = process.env.PORT || 3001;

console.log(`🚀 Server is running on http://localhost:${port}`);

export default {
  port,
  fetch: app.fetch,
};

