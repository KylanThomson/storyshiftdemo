<a href="https://chat.vercel.ai/">
  <img alt="Next.js 14 and App Router-ready AI chatbot." src="app/(chat)/opengraph-image.png">
  <h1 align="center">Chat SDK</h1>
</a>

<p align="center">
    Chat SDK is a free, open-source template built with Next.js and the AI SDK that helps you quickly build powerful chatbot applications.
</p>

<p align="center">
  <a href="https://chat-sdk.dev"><strong>Read Docs</strong></a> ·
  <a href="#features"><strong>Features</strong></a> ·
  <a href="#model-providers"><strong>Model Providers</strong></a> ·
  <a href="#deploy-your-own"><strong>Deploy Your Own</strong></a> ·
  <a href="#running-locally"><strong>Running locally</strong></a>
</p>
<br/>

## Features

- [Next.js](https://nextjs.org) App Router
  - Advanced routing for seamless navigation and performance
  - React Server Components (RSCs) and Server Actions for server-side rendering and increased performance
- [AI SDK](https://sdk.vercel.ai/docs)
  - Unified API for generating text, structured objects, and tool calls with LLMs
  - Hooks for building dynamic chat and generative user interfaces
  - Supports xAI (default), OpenAI, Fireworks, and other model providers
- **Knowledge Graph Integration**
  - Fast GraphRAG (Graph Retrieval-Augmented Generation) system
  - Interactive knowledge graph visualization with SVG rendering
  - Multi-tenant support with brand-specific knowledge bases
  - Structured fact extraction and source citation
- [shadcn/ui](https://ui.shadcn.com)
  - Styling with [Tailwind CSS](https://tailwindcss.com)
  - Component primitives from [Radix UI](https://radix-ui.com) for accessibility and flexibility
- Data Persistence
  - [Neon Serverless Postgres](https://vercel.com/marketplace/neon) for saving chat history and user data
  - [Vercel Blob](https://vercel.com/storage/blob) for efficient file storage
- [Auth.js](https://authjs.dev)
  - Simple and secure authentication

## Model Providers

This template ships with [xAI](https://x.ai) `grok-2-1212` as the default chat model. However, with the [AI SDK](https://sdk.vercel.ai/docs), you can switch LLM providers to [OpenAI](https://openai.com), [Anthropic](https://anthropic.com), [Cohere](https://cohere.com/), and [many more](https://sdk.vercel.ai/providers/ai-sdk-providers) with just a few lines of code.

## Deploy Your Own

You can deploy your own version of the Next.js AI Chatbot to Vercel with one click:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fvercel%2Fai-chatbot&env=AUTH_SECRET&envDescription=Learn+more+about+how+to+get+the+API+Keys+for+the+application&envLink=https%3A%2F%2Fgithub.com%2Fvercel%2Fai-chatbot%2Fblob%2Fmain%2F.env.example&demo-title=AI+Chatbot&demo-description=An+Open-Source+AI+Chatbot+Template+Built+With+Next.js+and+the+AI+SDK+by+Vercel.&demo-url=https%3A%2F%2Fchat.vercel.ai&products=%5B%7B%22type%22%3A%22integration%22%2C%22protocol%22%3A%22ai%22%2C%22productSlug%22%3A%22grok%22%2C%22integrationSlug%22%3A%22xai%22%7D%2C%7B%22type%22%3A%22integration%22%2C%22protocol%22%3A%22storage%22%2C%22productSlug%22%3A%22neon%22%2C%22integrationSlug%22%3A%22neon%22%7D%2C%7B%22type%22%3A%22integration%22%2C%22protocol%22%3A%22storage%22%2C%22productSlug%22%3A%22upstash-kv%22%2C%22integrationSlug%22%3A%22upstash%22%7D%2C%7B%22type%22%3A%22blob%22%7D%5D)

## Running locally

You will need to use the environment variables [defined in `.env.example`](.env.example) to run Next.js AI Chatbot. It's recommended you use [Vercel Environment Variables](https://vercel.com/docs/projects/environment-variables) for this, but a `.env` file is all that is necessary.

> Note: You should not commit your `.env` file or it will expose secrets that will allow others to control access to your various AI and authentication provider accounts.

1. Install Vercel CLI: `npm i -g vercel`
2. Link local instance with Vercel and GitHub accounts (creates `.vercel` directory): `vercel link`
3. Download your environment variables: `vercel env pull`

```bash
pnpm install
pnpm dev
```

Your app template should now be running on [localhost:3000](http://localhost:3000).

## Knowledge Graph API

The application provides a RESTful API for accessing the complete knowledge graph data, enabling external applications to query and render their own visualizations.

### API Endpoint

**Get Full Knowledge Graph**

```
GET /api/graph/full
```

Returns all nodes (entities) and edges (relationships) for a specified tenant/brand.

**Query Parameters:**

- `brandId` (required) - The brand identifier to retrieve graph data for
  - Options: `letsgobegreeat`, `usi`, `osaic`
- `tenant` (optional) - Alternative to brandId, use the internal tenant name directly
  - Options: `lets_go_be_great`, `usi`, `osaic`

**Example Request:**

```bash
curl http://localhost:3000/api/graph/full?brandId=letsgobegreeat \
  -H "Cookie: authjs.session-token=YOUR_SESSION_TOKEN"
```

### Authentication

The Knowledge Graph API requires authentication. You can authenticate using:

1. **Session Token** (for web applications)

   - Include the session cookie in your request
   - Obtain by logging in through the web UI

2. **API Secret Key** (for server-to-server)
   - Set `X-API-Secret` header with your `API_SECRET_KEY`
   - See [API_AUTHENTICATION.md](./API_AUTHENTICATION.md) for details

### Response Format

The API returns a JSON object with the following structure:

```typescript
{
  "tenant": string,           // Tenant identifier
  "nodes": KGNode[],          // Array of entity nodes
  "edges": KGEdge[],          // Array of relationships
  "types": string[],          // Unique entity types
  "sourcesByIndex": Record<number, string>  // Citation mapping
}
```

**Node Structure (KGNode):**

```typescript
{
  "id": string,              // Unique identifier (e.g., "Person:John Doe")
  "type": string,            // Entity type (e.g., "Person", "Organization")
  "label": string,           // Display name
  "url": string,             // Source URL (optional)
  "page": string,            // Page ID (optional)
  "attrs": {                 // Additional attributes (optional)
    "description": string,
    "summary": string,
    ...
  }
}
```

**Edge Structure (KGEdge):**

```typescript
{
  "id": string,              // Unique edge identifier
  "source": string,          // Source node ID
  "target": string,          // Target node ID
  "label": string,           // Relationship type (e.g., "WORKS_FOR", "ADDRESSES")
  "sourceIndices": number[]  // Citation indices (optional)
}
```

### Complete Example Response

```json
{
  "tenant": "lets_go_be_great",
  "nodes": [
    {
      "id": "service:risk management",
      "type": "service",
      "label": "risk management",
      "url": "https://letsgobegreat.com/services",
      "page": "1"
    },
    {
      "id": "risk:compliance issues",
      "type": "risk",
      "label": "compliance issues",
      "url": "https://letsgobegreat.com/risks"
    }
  ],
  "edges": [
    {
      "id": "e_0",
      "source": "service:risk management",
      "target": "risk:compliance issues",
      "label": "ADDRESSES",
      "sourceIndices": [1, 2]
    }
  ],
  "types": ["service", "risk", "organization"],
  "sourcesByIndex": {
    "1": "https://letsgobegreat.com/services",
    "2": "https://letsgobegreat.com/risks"
  }
}
```

### Using the API in Your Application

**JavaScript/TypeScript Example:**

```typescript
// Fetch knowledge graph data
async function fetchKnowledgeGraph(brandId: string) {
  const response = await fetch(`/api/graph/full?brandId=${brandId}`, {
    credentials: "include", // Include session cookies
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  const data = await response.json();
  return data;
}

// Use the data
const graphData = await fetchKnowledgeGraph("letsgobegreeat");
console.log(
  `Loaded ${graphData.nodes.length} nodes and ${graphData.edges.length} edges`
);

// Render with your preferred graph library (D3.js, Cytoscape, etc.)
renderGraph(graphData.nodes, graphData.edges);
```

**Python Example:**

```python
import requests

# Authentication
session_token = "your-session-token"
cookies = {"authjs.session-token": session_token}

# Or use API key
headers = {"X-API-Secret": "your-api-secret-key"}

# Fetch graph data
response = requests.get(
    "http://localhost:3000/api/graph/full",
    params={"brandId": "letsgobegreeat"},
    cookies=cookies  # or use headers for API key auth
)

data = response.json()
print(f"Loaded {len(data['nodes'])} nodes and {len(data['edges'])} edges")

# Process nodes and edges
for node in data['nodes']:
    print(f"Entity: {node['label']} (Type: {node['type']})")

for edge in data['edges']:
    print(f"Relationship: {edge['source']} --[{edge['label']}]--> {edge['target']}")
```

### Graph Visualization Libraries

The API returns data in a generic format compatible with popular graph visualization libraries:

- **[D3.js](https://d3js.org/)** - Flexible, low-level visualization library
- **[Cytoscape.js](https://js.cytoscape.org/)** - High-performance graph visualization
- **[Vis.js Network](https://visjs.org/)** - Easy-to-use network visualization
- **[Sigma.js](https://www.sigmajs.org/)** - WebGL-based graph rendering
- **[React Flow](https://reactflow.dev/)** - React-based node editor

### Error Handling

The API returns standard HTTP status codes:

- `200 OK` - Successful request
- `401 Unauthorized` - Missing or invalid authentication
- `503 Service Unavailable` - Neo4j database is offline or unreachable
- `400 Bad Request` - Invalid parameters

**Error Response Format:**

```json
{
  "error": "offline:api",
  "message": "Neo4j connection failed or timed out"
}
```

### Prerequisites

To use the Knowledge Graph API, ensure:

1. **Neo4j Database is Running**

   - Check Neo4j Aura console: https://console.neo4j.io/
   - Instance must be in "Running" state (not paused)
   - See [NEO4J_SETUP.md](./NEO4J_SETUP.md) for configuration

2. **Graph Data is Populated**

   - Database must contain nodes with `:Entity` label
   - Required node properties: `name`, `tenant`
   - Relationships should connect entities

3. **Environment Variables Configured**
   - `NEO4J_URI` - Connection string
   - `NEO4J_USER` - Database username
   - `NEO4J_PASSWORD` - Database password
   - `NEO4J_DATABASE` - Database name (usually "neo4j")

### Rate Limiting and Performance

- **Free Neo4j Aura Tier**:

  - Auto-pauses after 3 days of inactivity
  - May have query performance limitations
  - Consider upgrading for production use

- **Response Size**:

  - Large graphs (1000+ nodes) may take several seconds to load
  - Consider implementing pagination or filtering for production

- **Caching**:
  - Graph data can be cached client-side
  - Implement cache invalidation strategy based on your update frequency

### Next Steps

- **[API_DOCUMENTATION.md](./API_DOCUMENTATION.md)** - Complete API reference
- **[KNOWLEDGE_GRAPH.md](./KNOWLEDGE_GRAPH.md)** - Knowledge graph system details
- **[NEO4J_SETUP.md](./NEO4J_SETUP.md)** - Database configuration guide
- **[API_AUTHENTICATION.md](./API_AUTHENTICATION.md)** - Authentication setup

## API Documentation

This chatbot includes a comprehensive API system with knowledge graph integration. For detailed information about the API structure and usage:

- **[API Documentation](./API_DOCUMENTATION.md)** - Complete API reference including request/response formats, authentication, and error handling
- **[Knowledge Graph Documentation](./KNOWLEDGE_GRAPH.md)** - Detailed guide to the knowledge graph system, visualization, and data structures

### Key API Features

- **Chat API** (`/api/chat`) - Main endpoint for processing user messages with GraphRAG integration
- **Structured Responses** - JSON responses with embedded knowledge graph facts and source citations
- **Multi-tenant Support** - Brand-specific knowledge bases with tenant mapping
- **Interactive Visualization** - SVG-based knowledge graph rendering with clickable entities and relationships

### Knowledge Graph System

The application integrates with Fast GraphRAG to provide:

- **Entity Recognition** - Automatic extraction of entities (services, risks, organizations, etc.)
- **Relationship Mapping** - Directed relationships between entities (MITIGATES, IMPLEMENTS, ADDRESSES, etc.)
- **Source Attribution** - Clickable citations linking to original sources
- **Visual Representation** - Interactive graph visualization with entity grouping and relationship arrows

Example knowledge graph fact format:

```
(service:"risk management" url=https://example.com) -[ADDRESSES]-> (risk:"compliance issues") [1]
```

For complete implementation details, configuration options, and troubleshooting guides, see the documentation files linked above.
