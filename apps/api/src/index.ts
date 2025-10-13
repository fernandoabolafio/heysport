import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { User, ApiResponse } from '@repo/types';

const app = new Hono();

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

const port = process.env.PORT || 3001;

console.log(`🚀 Server is running on http://localhost:${port}`);

export default {
  port,
  fetch: app.fetch,
};

