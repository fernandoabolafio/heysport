import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { User, ApiResponse } from '@repo/types';
import fs from 'fs';
import { readFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { pathToFileURL } from 'url';
import { experimental_transcribe as transcribe } from 'ai';
import { openai } from '@ai-sdk/openai';
import { S3Client, PutObjectCommand, ListBucketsCommand, HeadBucketCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = new Hono();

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

// Initialize S3 client for Tigris
const s3Client = new S3Client({
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
    },
    region: "auto",
    endpoint: "https://t3.storage.dev",
    forcePathStyle: false,
});

const BUCKET_NAME = process.env.TIGRIS_BUCKET_NAME || 'heysport-audio';

// Log S3 configuration on startup
console.log('📦 S3/Tigris Configuration:');
console.log(`   Endpoint: https://t3.storage.dev`);
console.log(`   Bucket: ${BUCKET_NAME}`);
console.log(`   Access Key ID: ${process.env.AWS_ACCESS_KEY_ID ? '***' + process.env.AWS_ACCESS_KEY_ID.slice(-4) : 'NOT SET'}`);
console.log(`   Secret Key: ${process.env.AWS_SECRET_ACCESS_KEY ? '***' + process.env.AWS_SECRET_ACCESS_KEY.slice(-4) : 'NOT SET'}`);

// Enable CORS for all routes
app.use('/*', cors());

// Health check endpoint
app.get('/', (c) => {
  return c.json<ApiResponse>({
    success: true,
    message: 'HeySport API is running!',
  });
});

// S3 connection test endpoint
app.get('/api/test/s3', async (c) => {
  try {
    console.log('🧪 Testing S3 connection...');
    
    // Try to check if bucket exists
    try {
      await s3Client.send(new HeadBucketCommand({ Bucket: BUCKET_NAME }));
      console.log('✅ Bucket exists and is accessible');
      
      return c.json<ApiResponse>({
        success: true,
        message: 'S3 connection successful',
        data: {
          bucket: BUCKET_NAME,
          endpoint: 'https://t3.storage.dev',
          status: 'connected',
        },
      });
    } catch (headError: any) {
      console.error('❌ Bucket check failed:', {
        message: headError.message,
        code: headError.Code || headError.$metadata?.httpStatusCode,
        name: headError.name,
      });
      
      return c.json<ApiResponse>({
        success: false,
        message: 'S3 connection failed',
        data: {
          error: headError.message,
          code: headError.Code || headError.$metadata?.httpStatusCode,
          bucket: BUCKET_NAME,
          endpoint: 'https://t3.storage.dev',
          hint: headError.$metadata?.httpStatusCode === 403 
            ? 'Check your AWS credentials and bucket permissions'
            : headError.$metadata?.httpStatusCode === 404
            ? 'Bucket does not exist - create it first'
            : 'Unknown error',
        },
      }, 500);
    }
  } catch (error) {
    console.error('S3 test error:', error);
    return c.json<ApiResponse>({
      success: false,
      message: 'Failed to test S3 connection',
      data: { error: (error as Error).message },
    }, 500);
  }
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

    // // Upload to Tigris S3
    // console.log(`☁️ Uploading to Tigris...`);
    // console.log(`   Bucket: ${BUCKET_NAME}`);
    // console.log(`   Key: ${s3Key}`);
    // console.log(`   Size: ${buffer.length} bytes`);
    
    // try {
    //   await s3Client.send(
    //     new PutObjectCommand({
    //       Bucket: BUCKET_NAME,
    //       Key: s3Key,
    //       Body: buffer,
    //       ContentType: 'audio/m4a',
    //     })
    //   );
    //   console.log(`✅ Successfully uploaded to S3`);
    // } catch (s3Error: any) {
    //   console.error('❌ S3 Upload Error:', {
    //     message: s3Error.message,
    //     code: s3Error.Code || s3Error.$metadata?.httpStatusCode,
    //     requestId: s3Error.$metadata?.requestId,
    //   });
    //   throw new Error(`Failed to upload to storage: ${s3Error.message}`);
    // }

    // // Generate public URL for the file
    // // const publicUrl = `https://t3.storage.dev/${BUCKET_NAME}/${s3Key}`;
    // const publicUrl = await getSignedUrl(s3Client, new GetObjectCommand({
    //   Bucket: BUCKET_NAME,
    //   Key: s3Key,
    // }), {
    //   expiresIn: 3600, // 1 hour
    // });

    // console.log(`✅ File uploaded: ${publicUrl}`);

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

    return c.json<ApiResponse>({
      success: true,
      message: 'Audio transcribed successfully',
      data: {
        transcript,
        language,
        durationInSeconds,
        audioUrl: mp3Path,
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

