import http from 'http';
import url from 'url';

const PORT = 3000;

// Simple in-memory user store for demo
const users = new Map();

// Helper: Parse JSON body
function parseBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(data));
      } catch {
        resolve(null);
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // Health check
  if (pathname === '/health' && req.method === 'GET') {
    res.writeHead(200);
    res.end(JSON.stringify({ ok: true, service: 'okukolela-api' }));
    return;
  }

  // Register endpoint
  if (pathname === '/api/auth/register' && req.method === 'POST') {
    const body = await parseBody(req);
    
    if (!body || !body.email || !body.password) {
      res.writeHead(400);
      res.end(JSON.stringify({ error: 'Email and password required' }));
      return;
    }

    if (users.has(body.email)) {
      res.writeHead(409);
      res.end(JSON.stringify({ error: 'User already exists' }));
      return;
    }

    // Store user (in demo: no hashing)
    const userId = String(users.size + 1);
    users.set(body.email, {
      id: userId,
      email: body.email,
      password: body.password,
      name: body.name || 'User',
    });

    res.writeHead(201);
    res.end(JSON.stringify({
      accessToken: 'demo-access-token-' + Math.random().toString(36).substr(2, 9),
      refreshToken: 'demo-refresh-token-' + Math.random().toString(36).substr(2, 9),
      user: {
        id: userId,
        email: body.email,
        name: body.name || 'User',
        role: 'user',
      },
    }));
    return;
  }

  // Login endpoint
  if (pathname === '/api/auth/login' && req.method === 'POST') {
    const body = await parseBody(req);

    if (!body || !body.email || !body.password) {
      res.writeHead(400);
      res.end(JSON.stringify({ error: 'Email and password required' }));
      return;
    }

    const user = users.get(body.email);
    if (!user || user.password !== body.password) {
      res.writeHead(401);
      res.end(JSON.stringify({ error: 'Invalid credentials' }));
      return;
    }

    res.writeHead(200);
    res.end(JSON.stringify({
      accessToken: 'demo-access-token-' + Math.random().toString(36).substr(2, 9),
      refreshToken: 'demo-refresh-token-' + Math.random().toString(36).substr(2, 9),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: 'user',
      },
    }));
    return;
  }

  // Me endpoint
  if (pathname === '/api/auth/me' && req.method === 'GET') {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.writeHead(401);
      res.end(JSON.stringify({ error: 'No token provided' }));
      return;
    }
    // Demo: find first user by extracting email from token (naive)
    const user = users.values().next().value;
    if (!user) {
      res.writeHead(401);
      res.end(JSON.stringify({ error: 'User not found' }));
      return;
    }
    res.writeHead(200);
    res.end(JSON.stringify({
      id: user.id,
      email: user.email,
      name: user.name,
      role: 'user',
    }));
    return;
  }

  // Progress endpoints (mock)
  if (pathname.startsWith('/api/progress') && req.method === 'GET') {
    res.writeHead(200);
    res.end(JSON.stringify({
      progress: [],
      stats: {
        totalXp: 0,
        lessonsCompleted: 0,
        currentStreak: 0,
      },
    }));
    return;
  }

  if (pathname.startsWith('/api/progress') && req.method === 'POST') {
    res.writeHead(200);
    res.end(JSON.stringify({ ok: true, message: 'Progress saved' }));
    return;
  }

  // 404
  res.writeHead(404);
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`\n🚀 Okukolela API em http://localhost:${PORT}`);
  console.log(`✅ Backend pronto para receber requisições\n`);
});
