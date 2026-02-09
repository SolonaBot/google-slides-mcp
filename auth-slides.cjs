const { OAuth2Client } = require('google-auth-library');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

async function authorizeSlides() {
  try {
    // Read OAuth credentials
    const keysPath = './gcp-oauth.keys.json';
    const tokenPath = './.gcp-saved-tokens.json';

    const keys = JSON.parse(fs.readFileSync(keysPath, 'utf8'));

    // Create OAuth2 client
    const oauth2Client = new OAuth2Client(
      keys.installed.client_id,
      keys.installed.client_secret,
      keys.installed.redirect_uris[0]
    );

    // Generate auth URL
    const authUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: [
        'https://www.googleapis.com/auth/presentations',
        'https://www.googleapis.com/auth/drive.file',
        'https://www.googleapis.com/auth/drive'
      ],
      prompt: 'consent'
    });

    console.log('Authorize this app by visiting this url:', authUrl);
    console.log('After authorization, paste the code from the redirect URL here:');

    // Check if code is provided as argument
    const code = process.argv[2];
    if (!code) {
      console.log('Usage: node auth-slides.cjs <code>');
      process.exit(1);
    }

    try {
      // Exchange code for tokens
      const { tokens } = await oauth2Client.getToken(code);
      oauth2Client.setCredentials(tokens);

      // Save tokens
      fs.writeFileSync(tokenPath, JSON.stringify(tokens, null, 2));
      console.log('Tokens saved successfully!');

    } catch (error) {
      console.error('Error getting tokens:', error.message);
      process.exit(1);
    }

  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

authorizeSlides();