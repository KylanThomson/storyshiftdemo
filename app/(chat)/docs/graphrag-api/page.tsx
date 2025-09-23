import { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'GraphRAG Chat API Documentation',
    description: 'Complete guide for integrating with the GraphRAG-powered chat system',
};

export default function GraphRAGApiPage() {
    return (
        <div className="max-w-4xl mx-auto p-6 prose prose-slate bg-white text-black" style={{ colorScheme: 'light' }}>
            <div className="not-prose mb-8">
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-8 rounded-lg text-center">
                    <h1 className="text-3xl font-bold mb-2">GraphRAG Chat API Documentation</h1>
                    <p className="text-lg opacity-90">Complete guide for integrating with the GraphRAG-powered chat system</p>
                </div>
            </div>

            <div className="not-prose bg-slate-50 p-6 rounded-lg mb-8 text-black">
                <h3 className="text-lg font-semibold mb-4">Table of Contents</h3>
                <ul className="space-y-2">
                    <li><a href="#overview" className="text-blue-600 hover:underline">1. API Overview</a></li>
                    <li><a href="#authentication" className="text-blue-600 hover:underline">2. Authentication</a></li>
                    <li><a href="#endpoints" className="text-blue-600 hover:underline">3. API Endpoints</a></li>
                    <li><a href="#request-format" className="text-blue-600 hover:underline">4. Request Format</a></li>
                    <li><a href="#response-format" className="text-blue-600 hover:underline">5. Response Format</a></li>
                    <li><a href="#error-handling" className="text-blue-600 hover:underline">6. Error Handling</a></li>
                    <li><a href="#examples" className="text-blue-600 hover:underline">7. Code Examples</a></li>
                </ul>
            </div>

            <section id="overview">
                <h2>1. API Overview</h2>
                <p>The GraphRAG Chat API provides intelligent question-answering capabilities powered by GraphRAG (Graph Retrieval-Augmented Generation) technology. The API supports multi-tenant operations, allowing different brands/companies to access their specific knowledge graphs.</p>

                <div className="not-prose bg-blue-50 border border-blue-200 p-4 rounded-lg my-4 text-black">
                    <strong>Key Features:</strong>
                    <ul className="list-disc list-inside space-y-1 mt-2">
                        <li>Structured and legacy GraphRAG response formats</li>
                        <li>Multi-tenant support with brand-specific knowledge graphs</li>
                        <li>Session-based authentication and authorization</li>
                        <li>Rate limiting based on user types</li>
                        <li>Automatic fallback between structured and legacy APIs</li>
                        <li>Source attribution and fact retrieval</li>
                    </ul>
                </div>

                <div className="not-prose bg-gray-100 p-4 rounded font-mono text-sm text-black">
                    <strong>Base URL:</strong> https://yourdomain.com/api/chat
                </div>
            </section>

            <section id="authentication">
                <h2>2. Authentication</h2>
                <p>The API uses session-based authentication. Users must be logged in with a valid session to access the chat endpoints.</p>

                <h3>Authentication Flow</h3>
                <ol>
                    <li>User authenticates through the application's auth system</li>
                    <li>Session is established and stored</li>
                    <li>Each API request validates the session</li>
                    <li>User permissions are checked based on user type</li>
                </ol>

                <div className="not-prose bg-red-50 border border-red-200 p-4 rounded-lg my-4 text-black">
                    <strong>Important:</strong> All requests must include valid session cookies. Unauthenticated requests will receive a <code>401 Unauthorized</code> response.
                </div>
            </section>

            <section id="endpoints">
                <h2>3. API Endpoints</h2>

                <h3>Send Chat Message</h3>
                <div className="not-prose bg-gray-100 p-4 rounded font-mono text-sm mb-2 text-black">
                    <span className="bg-green-600 text-white px-2 py-1 rounded text-xs font-bold mr-2">POST</span>
                    <strong>/api/chat</strong>
                </div>
                <p>Sends a message to the GraphRAG system and receives an AI-generated response based on the knowledge graph.</p>

                <h3>Delete Chat</h3>
                <div className="not-prose bg-gray-100 p-4 rounded font-mono text-sm mb-2 text-black">
                    <span className="bg-red-600 text-white px-2 py-1 rounded text-xs font-bold mr-2">DELETE</span>
                    <strong>/api/chat?id=chatId</strong>
                </div>
                <p>Deletes a specific chat conversation. Only the chat owner can delete their chats.</p>
            </section>

            <section id="request-format">
                <h2>4. Request Format</h2>

                <h3>POST /api/chat</h3>
                <p>The request body must be JSON and conform to the following schema:</p>

                <pre className="bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto"><code>{JSON.stringify({
                    "id": "550e8400-e29b-41d4-a716-446655440000",
                    "message": {
                        "id": "550e8400-e29b-41d4-a716-446655440001",
                        "role": "user",
                        "parts": [
                            {
                                "type": "text",
                                "text": "What are your investment advisory services?"
                            }
                        ]
                    },
                    "selectedVisibilityType": "private",
                    "selectedBrandId": "usi"
                }, null, 2)}</code></pre>
            </section>

            <section id="response-format">
                <h2>5. Response Format</h2>

                <h3>Successful Response</h3>
                <p>The API returns different response formats depending on whether the structured or legacy GraphRAG API is used:</p>

                <h4>Structured Response Format</h4>
                <div className="not-prose bg-white border-2 border-gray-200 p-6 rounded-lg mb-6 text-black">
                    <p><span className="bg-green-600 text-white px-2 py-1 rounded text-xs font-bold">200</span> <strong>Success (Structured)</strong></p>
                    <pre className="bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto mt-4"><code>{JSON.stringify({
                        "id": "550e8400-e29b-41d4-a716-446655440002",
                        "role": "assistant",
                        "content": "{\"Research\":{\"targets\":[\"investment services\"],\"findings\":[...]},\"Chat_Response\":\"We offer comprehensive investment advisory services...\",\"Suggested_Actions\":[...]}",
                        "createdAt": "2024-01-15T10:30:00.000Z",
                        "isStructured": true
                    }, null, 2)}</code></pre>
                </div>
            </section>

            <section id="error-handling">
                <h2>6. Error Handling</h2>
                <p>The API uses structured error responses with specific error codes and messages.</p>

                <h3>Error Response Format</h3>
                <pre className="bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto"><code>{JSON.stringify({
                    "error": {
                        "code": "unauthorized:chat",
                        "message": "Authentication required to access chat API"
                    }
                }, null, 2)}</code></pre>

                <h3>Common Error Codes</h3>
                <div className="not-prose overflow-x-auto">
                    <table className="min-w-full border border-gray-300 text-sm bg-white text-black">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="border border-gray-300 px-4 py-2 text-left font-semibold text-black">Status</th>
                                <th className="border border-gray-300 px-4 py-2 text-left font-semibold text-black">Error Code</th>
                                <th className="border border-gray-300 px-4 py-2 text-left font-semibold text-black">Description</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td className="border border-gray-300 px-4 py-2 text-black"><span className="bg-red-600 text-white px-2 py-1 rounded text-xs font-bold">400</span></td>
                                <td className="border border-gray-300 px-4 py-2 text-black"><code>bad_request:api</code></td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Invalid request format or parameters</td>
                            </tr>
                            <tr>
                                <td className="border border-gray-300 px-4 py-2 text-black"><span className="bg-red-600 text-white px-2 py-1 rounded text-xs font-bold">401</span></td>
                                <td className="border border-gray-300 px-4 py-2 text-black"><code>unauthorized:chat</code></td>
                                <td className="border border-gray-300 px-4 py-2 text-black">No valid session found</td>
                            </tr>
                            <tr>
                                <td className="border border-gray-300 px-4 py-2 text-black"><span className="bg-red-600 text-white px-2 py-1 rounded text-xs font-bold">403</span></td>
                                <td className="border border-gray-300 px-4 py-2 text-black"><code>forbidden:chat</code></td>
                                <td className="border border-gray-300 px-4 py-2 text-black">User doesn't own the requested chat</td>
                            </tr>
                            <tr>
                                <td className="border border-gray-300 px-4 py-2 text-black"><span className="bg-red-600 text-white px-2 py-1 rounded text-xs font-bold">429</span></td>
                                <td className="border border-gray-300 px-4 py-2 text-black"><code>rate_limit:chat</code></td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Daily message limit exceeded</td>
                            </tr>
                            <tr>
                                <td className="border border-gray-300 px-4 py-2 text-black"><span className="bg-red-600 text-white px-2 py-1 rounded text-xs font-bold">503</span></td>
                                <td className="border border-gray-300 px-4 py-2 text-black"><code>offline:chat</code></td>
                                <td className="border border-gray-300 px-4 py-2 text-black">GraphRAG service unavailable</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            <section id="examples">
                <h2>7. Code Examples</h2>

                <h3>JavaScript/TypeScript Example</h3>
                <pre className="bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto"><code>{`async function sendChatMessage(question, brandId) {
  const chatId = crypto.randomUUID();
  const messageId = crypto.randomUUID();
  
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      id: chatId,
      message: {
        id: messageId,
        role: 'user',
        parts: [{ type: 'text', text: question }]
      },
      selectedVisibilityType: 'private',
      selectedBrandId: brandId || 'letsgobegreeat'
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error('API Error: ' + error.error.code);
  }

  return await response.json();
}

// Usage example
const result = await sendChatMessage(
  "What investment services do you offer?", 
  "usi"
);`}</code></pre>

                <h3>Python Example</h3>
                <pre className="bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto"><code>{`import requests
import json
import uuid

def send_chat_message(question, brand_id="letsgobegreeat"):
    chat_id = str(uuid.uuid4())
    message_id = str(uuid.uuid4())
    
    payload = {
        "id": chat_id,
        "message": {
            "id": message_id,
            "role": "user",
            "parts": [{"type": "text", "text": question}]
        },
        "selectedVisibilityType": "private",
        "selectedBrandId": brand_id
    }
    
    response = requests.post(
        "https://yourdomain.com/api/chat",
        json=payload,
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200:
        error_data = response.json()
        raise Exception(f"API Error: {error_data['error']['code']}")
    
    return response.json()

# Usage example
result = send_chat_message("What are your risk management programs?", "usi")`}</code></pre>

                <h3>cURL Example</h3>
                <pre className="bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto"><code>{`curl -X POST https://yourdomain.com/api/chat \\
  -H "Content-Type: application/json" \\
  -H "Cookie: your-session-cookie" \\
  -d '{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "message": {
      "id": "550e8400-e29b-41d4-a716-446655440001",
      "role": "user",
      "parts": [
        {
          "type": "text",
          "text": "What insurance coverage does my business need?"
        }
      ]
    },
    "selectedVisibilityType": "private",
    "selectedBrandId": "usi"
  }'`}</code></pre>
            </section>

            <div className="not-prose bg-blue-50 border border-blue-200 p-6 rounded-lg mt-8 text-black">
                <h3 className="font-semibold text-lg mb-2">Quick Reference</h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full border border-gray-300 bg-white text-black">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="border border-gray-300 px-4 py-2 text-left font-semibold text-black">Endpoint</th>
                                <th className="border border-gray-300 px-4 py-2 text-left font-semibold text-black">Method</th>
                                <th className="border border-gray-300 px-4 py-2 text-left font-semibold text-black">Purpose</th>
                                <th className="border border-gray-300 px-4 py-2 text-left font-semibold text-black">Auth Required</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td className="border border-gray-300 px-4 py-2 text-black"><code>/api/chat</code></td>
                                <td className="border border-gray-300 px-4 py-2 text-black">POST</td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Send message to GraphRAG system</td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Yes</td>
                            </tr>
                            <tr>
                                <td className="border border-gray-300 px-4 py-2 text-black"><code>/api/chat?id=chatId</code></td>
                                <td className="border border-gray-300 px-4 py-2 text-black">DELETE</td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Delete chat conversation</td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Yes</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
