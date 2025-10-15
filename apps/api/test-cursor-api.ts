import 'dotenv/config';

interface CursorAgentResponse {
  id: string;
  status: string;
  [key: string]: unknown;
}

async function testCursorAPI() {
  const apiKey = process.env.CURSOR_API_KEY;
  
  if (!apiKey) {
    console.error('❌ CURSOR_API_KEY not found in environment variables');
    process.exit(1);
  }

  console.log('🚀 Testing Cursor API...');
  console.log('📝 API Key:', apiKey.substring(0, 10) + '...');

  const testPrompt = 'Add a comment to the top of the index.ts file saying "Test from Cursor API"';

  try {
    console.log('📤 Sending request to Cursor API...');
    console.log('📝 Test prompt:', testPrompt);
    
    const response = await fetch('https://api.cursor.com/v0/agents', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: { text: testPrompt },
        source: {
          repository: 'https://github.com/fernandoabolafio/heysport',
          ref: 'main',
        },
      }),
    });

    console.log('📥 Response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Cursor API error:', response.status, '-', errorText);
      process.exit(1);
    }

    const result = await response.json() as CursorAgentResponse;
    
    console.log('✅ Success! Background agent launched');
    console.log('🆔 Agent ID:', result.id);
    console.log('📊 Status:', result.status);
    console.log('📦 Full response:', JSON.stringify(result, null, 2));
    
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

testCursorAPI();

