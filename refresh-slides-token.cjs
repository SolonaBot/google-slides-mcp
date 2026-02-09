const { OAuth2Client } = require('google-auth-library');
const fs = require('fs');
const path = require('path');

async function refreshSlidesToken() {
  try {
    // Read OAuth credentials
    const keysPath = '/Users/apple/.config/google-slides-mcp/gcp-oauth.keys.json';
    const tokenPath = '/Users/apple/.config/google-slides-mcp/.gcp-saved-tokens.json';
    const localTokenPath = './.gcp-saved-tokens.json';
    
    const keys = JSON.parse(fs.readFileSync(keysPath, 'utf8'));
    const existingTokens = JSON.parse(fs.readFileSync('/Users/apple/.config/gmail-mcp/.gcp-saved-tokens.json', 'utf8'));
    
    // Create OAuth2 client
    const oauth2Client = new OAuth2Client(
      keys.installed.client_id,
      keys.installed.client_secret,
      keys.installed.redirect_uris[0]
    );
    
    // Set refresh token
    oauth2Client.setCredentials({
      refresh_token: existingTokens.refresh_token
    });
    
    console.log('Refreshing Google Slides token...');
    
    // Refresh access token
    const { credentials } = await oauth2Client.refreshAccessToken();
    
    // Create new token file with Google Slides scopes
    const newTokens = {
      type: "authorized_user",
      client_id: keys.installed.client_id,
      client_secret: keys.installed.client_secret,
      refresh_token: existingTokens.refresh_token,
      access_token: credentials.access_token,
      expiry_date: credentials.expiry_date,
      token_type: "Bearer",
      scope: [
        "https://www.googleapis.com/auth/presentations",
        "https://www.googleapis.com/auth/drive.file",
        "https://www.googleapis.com/auth/drive"
      ]
    };
    
    // Save refreshed tokens to both locations
    fs.writeFileSync(tokenPath, JSON.stringify(newTokens, null, 2), { mode: 0o600 });
    fs.writeFileSync(localTokenPath, JSON.stringify(newTokens, null, 2), { mode: 0o600 });
    
    console.log('✅ Google Slides token refreshed successfully!');
    console.log('New expiry:', new Date(credentials.expiry_date).toISOString());
    
  } catch (error) {
    console.error('❌ Error refreshing Google Slides token:', error.message);
    process.exit(1);
  }
}

refreshSlidesToken();