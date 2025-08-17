const express = require('express');
const { google } = require('googleapis');
const { oauth2Client } = require('../config/oauth');

const router = express.Router();

// Generate OAuth2 URL
router.get('/google', (req, res) => {
  const scopes = [
    'https://www.googleapis.com/auth/gmail.readonly',
    'https://www.googleapis.com/auth/gmail.modify',
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/userinfo.profile'
  ];

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes,
    prompt: 'consent'
  });

  res.json({ authUrl });
});

// Handle OAuth2 callback
router.post('/google/callback', async (req, res) => {
  const { code } = req.body;

  try {
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Get user info
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const userInfo = await oauth2.userinfo.get();

    res.json({
      success: true,
      user: userInfo.data,
      tokens: tokens
    });
  } catch (error) {
    console.error('Error during OAuth callback:', error);
    res.status(400).json({
      success: false,
      error: 'Failed to authenticate with Google'
    });
  }
});

// Verify token
router.post('/verify', async (req, res) => {
  const { accessToken } = req.body;

  try {
    oauth2Client.setCredentials({ access_token: accessToken });
    
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const userInfo = await oauth2.userinfo.get();

    res.json({
      success: true,
      user: userInfo.data
    });
  } catch (error) {
    console.error('Token verification failed:', error);
    res.status(401).json({
      success: false,
      error: 'Invalid or expired token'
    });
  }
});

module.exports = router;
