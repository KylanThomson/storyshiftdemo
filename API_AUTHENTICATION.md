# API Authentication Guide

This document explains how to authenticate with the API for service-to-service communication.

## Overview

The API supports two authentication methods:

1. **NextAuth Session** - For UI/browser-based access (users logging in through the web interface)
2. **API Key Authentication** - For service-to-service communication (external applications calling the API)

## API Key Authentication

### Setup

1. **Generate an API Secret Key**

   Generate a secure random string (32+ characters):

   ```bash
   # Using OpenSSL
   openssl rand -base64 32

   # Or visit https://generate-secret.vercel.app/32
   ```

2. **Add to Vercel Environment Variables**

   In your Vercel project dashboard:

   - Go to Settings → Environment Variables
   - Add a new variable:
     - Name: `API_SECRET_KEY`
     - Value: Your generated secret key
     - Environments: Production, Preview, Development (select all)

3. **Deploy Your Changes**

   After adding the environment variable, redeploy your application:

   ```bash
   git push
   # Or trigger a redeploy in Vercel dashboard
   ```

### Usage

To authenticate API requests from your external application, include the API key in the request headers:

#### Example: JavaScript/TypeScript

```javascript
const response = await fetch(
  "https://storyshift-demo-qu95ai66c-storyshift.vercel.app/api/chat",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": "your-api-secret-key-here",
    },
    body: JSON.stringify({
      id: "chat-uuid",
      message: {
        id: "message-uuid",
        role: "user",
        parts: [
          {
            type: "text",
            text: "What are the key risks in healthcare?",
          },
        ],
      },
      selectedVisibilityType: "private",
      selectedBrandId: "storyshift",
    }),
  }
);

const data = await response.json();
console.log(data);
```

#### Example: cURL

```bash
curl -X POST https://storyshift-demo-qu95ai66c-storyshift.vercel.app/api/chat \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-api-secret-key-here" \
  -d '{
    "id": "chat-uuid",
    "message": {
      "id": "message-uuid",
      "role": "user",
      "parts": [
        {
          "type": "text",
          "text": "What are the key risks in healthcare?"
        }
      ]
    },
    "selectedVisibilityType": "private",
    "selectedBrandId": "storyshift"
  }'
```

#### Example: Python

```python
import requests

url = "https://storyshift-demo-qu95ai66c-storyshift.vercel.app/api/chat"
headers = {
    "Content-Type": "application/json",
    "x-api-key": "your-api-secret-key-here"
}
payload = {
    "id": "chat-uuid",
    "message": {
        "id": "message-uuid",
        "role": "user",
        "parts": [
            {
                "type": "text",
                "text": "What are the key risks in healthcare?"
            }
        ]
    },
    "selectedVisibilityType": "private",
    "selectedBrandId": "storyshift"
}

response = requests.post(url, json=payload, headers=headers)
print(response.json())
```

## Available API Endpoints

All endpoints support API key authentication via the `x-api-key` header:

- `POST /api/chat` - Send chat messages and receive AI responses
- `DELETE /api/chat?id=<chat-id>` - Delete a chat session
- `GET /api/history` - Get chat history
- `GET /api/vote?chatId=<chat-id>` - Get votes for a chat
- `PATCH /api/vote` - Submit a vote

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for complete API reference.

## Security Best Practices

1. **Never Commit API Keys** - Keep `API_SECRET_KEY` out of your codebase
2. **Use Environment Variables** - Store the key in environment variables on both sides
3. **Rotate Keys Regularly** - Generate new keys periodically
4. **Use HTTPS Only** - Always use HTTPS endpoints to prevent key interception
5. **Limit Exposure** - Only share the key with applications that need it
6. **Monitor Usage** - Track API usage and watch for unusual patterns

## Vercel Deployment Protection

With this implementation:

- **Vercel SSO remains enabled** - The UI is still protected by Vercel's authentication
- **API endpoints bypass SSO** - When a valid API key is provided
- **No API key = Regular auth flow** - Browser users still authenticate normally

This allows you to:

- Keep the web interface protected from public access
- Allow your other Vercel application to access the API with the secret key
- Maintain existing user authentication for the UI

## Troubleshooting

### 401 Unauthorized

- Verify the `x-api-key` header is included in your request
- Check that the key matches the `API_SECRET_KEY` in Vercel environment variables
- Ensure the environment variable is set for the correct environment (Production/Preview/Development)

### 403 Forbidden

- The API key is valid, but you may not have permission to access the specific resource
- Check chat ownership and user permissions

### 503 Service Unavailable

- The GraphRAG service may be temporarily unavailable
- Check the `FAST_GRAPHRAG_QA_URL` or `STRUCTURED_GRAPHRAG_QA_URL` configuration

## Integration with Other Vercel Applications

To integrate from another Vercel application:

1. **Add API_SECRET_KEY to your calling application**

   - In your other Vercel project, add the same `API_SECRET_KEY` as an environment variable
   - This allows your app to authenticate with this API

2. **Make requests with the key**

   ```javascript
   const response = await fetch(`${process.env.STORYSHIFT_API_URL}/api/chat`, {
     headers: {
       "x-api-key": process.env.API_SECRET_KEY,
       "Content-Type": "application/json",
     },
     // ... rest of request
   });
   ```

3. **Add the API URL to your environment**
   - `STORYSHIFT_API_URL=https://storyshift-demo-qu95ai66c-storyshift.vercel.app`

## Testing

After deployment, test the API key authentication:

```bash
# This should return 401/403 without API key
curl https://storyshift-demo-qu95ai66c-storyshift.vercel.app/api/history

# This should succeed with valid API key
curl -H "x-api-key: your-api-secret-key-here" \
  https://storyshift-demo-qu95ai66c-storyshift.vercel.app/api/history
```
