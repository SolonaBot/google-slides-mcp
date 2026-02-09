# Google Slides MCP OAuth Setup Guide

## Overview
This guide will walk you through setting up OAuth 2.0 authentication for the Google Slides MCP in Google Cloud Console to resolve "invalid_client" errors.

## Current Configuration Analysis

**From your existing credentials:**
- Project ID: `atomic-envelope-452522-k3`
- Client ID: `1044831079369-34qghchpus8c8ms3n1ohfisj9gn0r8o8.apps.googleusercontent.com`
- Client Secret: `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`
- Redirect URI: `http://localhost`

**Required Scopes:**
- `https://www.googleapis.com/auth/presentations`
- `https://www.googleapis.com/auth/drive.file`
- `https://www.googleapis.com/auth/drive`

## Step-by-Step OAuth Setup Instructions

### Step 1: Access Google Cloud Console

1. **Navigate to Google Cloud Console:**
   - Open your browser and go to: https://console.cloud.google.com
   - Sign in with your Google account

2. **Select the Correct Project:**
   - In the top navigation bar, click on the project selector
   - Find and select the project: `atomic-envelope-452522-k3`
   - If you don't see this project, you may need to create a new one or verify access

### Step 2: Enable Required APIs

1. **Navigate to APIs & Services:**
   - In the left sidebar, click on "APIs & Services"
   - Click on "Library"

2. **Enable Google Slides API:**
   - In the search bar, type "Google Slides API"
   - Click on "Google Slides API" from the results
   - Click the "Enable" button if it's not already enabled
   - Wait for the API to be enabled

3. **Enable Google Drive API:**
   - Go back to the API Library
   - Search for "Google Drive API"
   - Click on "Google Drive API" from the results
   - Click the "Enable" button if it's not already enabled

### Step 3: Configure OAuth Consent Screen

1. **Navigate to OAuth Consent Screen:**
   - In the left sidebar, click on "APIs & Services"
   - Click on "OAuth consent screen"

2. **Configure Consent Screen:**
   - If you haven't set up the consent screen:
     - Choose "External" (unless you're using Google Workspace)
     - Click "Create"
   - Fill in the required fields:
     - **App name:** `Google Slides MCP`
     - **User support email:** Your email address
     - **Developer contact information:** Your email address
   - Click "Save and Continue"

3. **Add Scopes:**
   - Click "Add or Remove Scopes"
   - Add the following scopes:
     - `https://www.googleapis.com/auth/presentations`
     - `https://www.googleapis.com/auth/drive.file`
     - `https://www.googleapis.com/auth/drive`
   - Click "Update" then "Save and Continue"

4. **Add Test Users (if in testing mode):**
   - Add your email address as a test user
   - Click "Save and Continue"

### Step 4: Configure OAuth 2.0 Client ID

1. **Navigate to Credentials:**
   - In the left sidebar, click on "APIs & Services"
   - Click on "Credentials"

2. **Find Your OAuth 2.0 Client:**
   - Look for the existing OAuth 2.0 Client ID that matches your client ID: `1044831079369-34qghchpus8c8ms3n1ohfisj9gn0r8o8`
   - Click on the pencil icon (edit) next to it

3. **Verify/Update Client Configuration:**
   - **Application type:** Should be "Desktop application"
   - **Name:** Can be any descriptive name like "Google Slides MCP Client"
   - **Authorized redirect URIs:** 
     - Ensure `http://localhost` is listed
     - If not present, click "Add URI" and add `http://localhost`
   - Click "Save"

4. **Download Credentials (if needed):**
   - After saving, you'll see a download button or modal
   - Download the JSON file to verify it matches your existing credentials

### Step 5: Verify Project Configuration

1. **Check Project Status:**
   - Ensure your project is not in a suspended or restricted state
   - Verify that billing is enabled (if required)

2. **Check Quotas:**
   - Go to "APIs & Services" > "Quotas"
   - Verify that you have sufficient quota for the Google Slides API

## Troubleshooting Common Issues

### Issue: "invalid_client" Error
**Possible Causes:**
- OAuth client ID doesn't exist in the specified project
- Client secret is incorrect
- Redirect URI mismatch
- Project access issues

**Solutions:**
1. Verify the client ID exists in Google Cloud Console
2. Regenerate client secret if needed
3. Ensure redirect URI matches exactly
4. Check project permissions

### Issue: "insufficient_scope" Error
**Solution:**
- Ensure all required scopes are added to the OAuth consent screen
- Re-authorize with updated scopes

### Issue: "access_denied" Error
**Solution:**
- Add your email as a test user in the OAuth consent screen
- Ensure the consent screen is properly configured

## Testing Your OAuth Configuration

After completing the setup, you can test the configuration by:

1. **Running the token refresh script:**
   ```bash
   cd google-slides-mcp
   npm run refresh
   ```

2. **Testing the MCP server:**
   ```bash
   npm run build
   npm start
   ```

3. **Creating a test presentation:**
   Use the MCP tool to create a presentation and verify it works without authentication errors.

## Security Best Practices

1. **Keep credentials secure:**
   - Store OAuth credentials in secure location
   - Use appropriate file permissions (600)
   - Don't commit credentials to version control

2. **Limit scopes:**
   - Only request necessary scopes
   - Regularly review and update permissions

3. **Monitor usage:**
   - Check API usage in Google Cloud Console
   - Set up quota alerts

## Next Steps

After completing this setup:
1. Test the OAuth configuration
2. Verify Google Slides MCP functionality
3. Document any additional configuration needed
4. Set up monitoring for token refresh

## Support Resources

- [Google Cloud Console](https://console.cloud.google.com)
- [Google Slides API Documentation](https://developers.google.com/slides)
- [OAuth 2.0 Documentation](https://developers.google.com/identity/protocols/oauth2)