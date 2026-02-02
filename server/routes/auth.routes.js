// server/routes/auth.routes.js
import { Router } from 'express';
import axios from 'axios';
import { generateState } from '../utils/authUtils.js';

const router = Router();
const authStates = new Map();

// =========================
// GOOGLE OAUTH (REAL)
// =========================
router.get('/google', (req, res) => {
  const state = generateState();
  authStates.set(state, { provider: 'google' });

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth'); // ✅ no space
  authUrl.searchParams.append('client_id', process.env.GOOGLE_CLIENT_ID);
  authUrl.searchParams.append('redirect_uri', process.env.GOOGLE_REDIRECT_URI);
  authUrl.searchParams.append('response_type', 'code');
  authUrl.searchParams.append('scope', 'openid profile email');
  authUrl.searchParams.append('state', state);
  authUrl.searchParams.append('access_type', 'offline');
  authUrl.searchParams.append('prompt', 'consent');

  res.redirect(authUrl.toString());
});

router.get('/google/callback', async (req, res) => {
  const { code, state } = req.query;
  const stored = authStates.get(state);
  if (!stored || stored.provider !== 'google') {
    return res.status(400).send('Invalid state');
  }

  try {
    const tokenRes = await axios.post(
      'https://oauth2.googleapis.com/token', // ✅ no space
      {
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        code,
        redirect_uri: process.env.GOOGLE_REDIRECT_URI,
        grant_type: 'authorization_code'
      },
      { headers: { 'Content-Type': 'application/json' } }
    );

    const { id_token } = tokenRes.data;
    const payload = JSON.parse(Buffer.from(id_token.split('.')[1], 'base64').toString());

    req.session.userId = `google|${payload.sub}`;
    req.session.email = payload.email;
    req.session.isAuthenticated = true;

    authStates.delete(state);
    res.redirect('http://localhost:8080');
  } catch (err) {
    console.error('Google OAuth error:', err.response?.data || err.message);
    res.status(500).send('Google authentication failed');
  }
});

// =========================
// TELEBIRR — MOCK MODE (RECOMMENDED FOR DEV)
// =========================
router.get('/telebirr', (req, res) => {
  req.session.userId = 'dev_user_' + Date.now();
  req.session.isAuthenticated = true;
  res.redirect('http://localhost:8080');
});

// =========================
// LOGOUT
// =========================
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.json({ success: true });
  });
});

export default router;