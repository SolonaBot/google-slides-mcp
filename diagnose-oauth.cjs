#!/usr/bin/env node
const { OAuth2Client } = require('google-auth-library');
const fs = require('fs');
const path = require('path');

async function diagnoseOAuthSetup() {
  console.log('🔍 Google Slides MCP OAuth Diagnostic Report');
  console.log('=' .repeat(50));
  
  try {
    // Check credentials file
    const keysPath = path.join(__dirname, 'gcp-oauth.keys.json');
    console.log(`\n📂 Checking credentials file: ${keysPath}`);
    
    if (!fs.existsSync(keysPath)) {
      console.log('❌ Credentials file not found');
      return;
    }
    
    const keys = JSON.parse(fs.readFileSync(keysPath, 'utf8'));
    console.log('✅ Credentials file found');
    console.log(`   Project ID: ${keys.installed.project_id}`);
    console.log(`   Client ID: ${keys.installed.client_id}`);
    console.log(`   Redirect URI: ${keys.installed.redirect_uris[0]}`);
    
    // Test OAuth client creation
    console.log('\n🔐 Testing OAuth2 client creation...');
    const oauth2Client = new OAuth2Client(
      keys.installed.client_id,
      keys.installed.client_secret,
      keys.installed.redirect_uris[0]
    );
    console.log('✅ OAuth2 client created successfully');
    
    // Check token file
    const tokenPath = path.join(__dirname, '.gcp-saved-tokens.json');
    console.log(`\n🎫 Checking token file: ${tokenPath}`);
    
    if (!fs.existsSync(tokenPath)) {
      console.log('❌ Token file not found');
      console.log('   You need to run the initial OAuth flow');
      
      // Generate auth URL
      const authUrl = oauth2Client.generateAuthUrl({
        access_type: 'offline',
        scope: [
          'https://www.googleapis.com/auth/presentations',
          'https://www.googleapis.com/auth/drive.file',
          'https://www.googleapis.com/auth/drive'
        ]
      });
      
      console.log('\n🔗 To complete OAuth setup, visit this URL:');
      console.log(authUrl);
      console.log('\n📝 After authorization, you\'ll need to extract the code from the callback URL');
      return;
    }
    
    const tokens = JSON.parse(fs.readFileSync(tokenPath, 'utf8'));
    console.log('✅ Token file found');
    
    // Check token validity
    oauth2Client.setCredentials(tokens);
    
    if (tokens.expiry_date && Date.now() >= (tokens.expiry_date - 5 * 60 * 1000)) {
      console.log('⚠️  Access token is expired or about to expire');
      
      if (tokens.refresh_token) {
        console.log('🔄 Attempting to refresh token...');
        try {
          const response = await oauth2Client.refreshAccessToken();
          console.log('✅ Token refresh successful');
          
          // Save refreshed tokens
          fs.writeFileSync(tokenPath, JSON.stringify(response.credentials, null, 2));
          console.log('💾 Refreshed tokens saved');
        } catch (refreshError) {
          console.log('❌ Token refresh failed:', refreshError.message);
          console.log('   You may need to re-authorize the application');
        }
      } else {
        console.log('❌ No refresh token available');
        console.log('   Full re-authorization required');
      }
    } else {
      console.log('✅ Access token is valid');
    }
    
    // Test API access
    console.log('\n🧪 Testing Google Slides API access...');
    const { google } = require('googleapis');
    const slides = google.slides({ version: 'v1', auth: oauth2Client });
    
    try {
      // This will fail if OAuth is not properly configured
      const testResponse = await slides.presentations.create({
        requestBody: {
          title: 'OAuth Diagnostic Test - DELETE ME'
        }
      });
      
      console.log('✅ Google Slides API access successful!');
      console.log(`   Created test presentation: ${testResponse.data.presentationId}`);
      
      // Clean up test presentation
      const drive = google.drive({ version: 'v3', auth: oauth2Client });
      await drive.files.delete({
        fileId: testResponse.data.presentationId
      });
      console.log('🗑️  Test presentation deleted');
      
    } catch (apiError) {
      console.log('❌ Google Slides API access failed:', apiError.message);
      
      if (apiError.message.includes('invalid_client')) {
        console.log('\n🚨 INVALID_CLIENT ERROR DETECTED');
        console.log('   This usually means:');
        console.log('   1. The OAuth client doesn\'t exist in Google Cloud Console');
        console.log('   2. The client secret is incorrect');
        console.log('   3. The project ID doesn\'t match');
        console.log('   4. The client is disabled or suspended');
        console.log('\n   Please follow the OAuth setup guide to fix this issue.');
      }
    }
    
    console.log('\n📋 Diagnostic Summary:');
    console.log('   1. Follow the OAuth setup guide if you see any ❌ above');
    console.log('   2. Ensure all required APIs are enabled in Google Cloud Console');
    console.log('   3. Verify OAuth consent screen is properly configured');
    console.log('   4. Check that your client credentials match exactly');
    
  } catch (error) {
    console.log('❌ Diagnostic failed:', error.message);
    console.log('   Please check your setup and try again');
  }
}

diagnoseOAuthSetup().catch(console.error);