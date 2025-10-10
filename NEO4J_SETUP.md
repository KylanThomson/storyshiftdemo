# Neo4j Setup Guide

This guide will help you configure Neo4j for the full knowledge graph visualization feature.

## What is Neo4j?

Neo4j is a graph database that stores your knowledge graph data as nodes (entities) and relationships (edges). The application uses Neo4j to:

- Store structured knowledge graph data for each tenant/brand
- Enable full knowledge graph visualization in the UI
- Support graph-based queries for retrieving relevant facts

**Note:** Neo4j is **optional** for basic chat functionality. The chat API will work without Neo4j by calling the GraphRAG Cloud Function directly. However, the "Knowledge Graph" button in the UI requires Neo4j to display the full graph visualization.

## Getting Neo4j Credentials

### Option 1: Neo4j AuraDB (Recommended - Free Tier Available)

1. **Create a Neo4j AuraDB Account**

   - Go to https://neo4j.com/cloud/aura/
   - Click "Start Free" or "Sign Up"
   - Create an account (it's free for the starter tier)

2. **Create a New Instance**

   - Once logged in, click "Create Instance"
   - Choose "AuraDB Free" (no credit card required)
   - Select your preferred region (choose one close to your users)
   - Give your instance a name (e.g., "storyshift-knowledge-graph")
   - Click "Create Instance"

3. **Save Your Credentials**

   - **IMPORTANT:** After creation, Neo4j will show your credentials ONCE
   - Download the credentials file or copy them immediately
   - You'll need:
     - Connection URI (e.g., `neo4j+s://xxxxx.databases.neo4j.io`)
     - Username (usually `neo4j`)
     - Password (auto-generated, looks like `xxxxxxxxxxx`)

4. **Wait for Instance to Start**
   - The instance may take 1-2 minutes to become available
   - Status will change from "Creating" to "Running"

### Option 2: Self-Hosted Neo4j

If you prefer to run Neo4j yourself:

1. **Install Neo4j Desktop**

   - Download from https://neo4j.com/download/
   - Follow installation instructions for your OS

2. **Create a Local Database**

   - Open Neo4j Desktop
   - Click "New Project"
   - Click "Add Database" → "Create a Local Database"
   - Set a password
   - Start the database

3. **Get Connection Details**
   - Default URI: `neo4j://localhost:7687`
   - Default user: `neo4j`
   - Password: whatever you set during creation

## Adding Credentials to Your Environment

1. **Open your `.env.local` file** in the project root

2. **Add the following environment variables:**

```bash
# Neo4j Database Connection (for full knowledge graph visualization)
NEO4J_URI=neo4j+s://your-instance.databases.neo4j.io
NEO4J_USER=neo4j
NEO4J_PASSWORD=your-actual-password-here
NEO4J_DATABASE=neo4j
NEO4J_TIMEOUT_MS=15000
```

3. **Replace the placeholder values:**
   - `NEO4J_URI`: Your actual connection URI from Neo4j
   - `NEO4J_USER`: Usually `neo4j` (unless you changed it)
   - `NEO4J_PASSWORD`: The password you saved during setup
   - `NEO4J_DATABASE`: Usually `neo4j` (default database name)

### Example Configuration

For Neo4j AuraDB:

```bash
NEO4J_URI=neo4j+s://abc12345.databases.neo4j.io
NEO4J_USER=neo4j
NEO4J_PASSWORD=MySecurePassword123!
NEO4J_DATABASE=neo4j
NEO4J_TIMEOUT_MS=15000
```

For local Neo4j:

```bash
NEO4J_URI=neo4j://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=localpassword
NEO4J_DATABASE=neo4j
NEO4J_TIMEOUT_MS=15000
```

## Important URI Format Notes

- **Neo4j Aura (cloud):** Use `neo4j+s://` for secure connections
- **Local development:** Use `neo4j://` or `bolt://` for local connections
- **Encrypted local:** Use `neo4j+s://` or `bolt+s://` for encrypted local connections

## Populating Your Neo4j Database

Before the knowledge graph visualization will work, you need to populate your Neo4j database with data. Your data should follow this structure:

### Required Node Structure

```cypher
// Nodes should have the :Entity label
(:Entity {
  name: "entity-name",
  tenant: "tenant-name",  // e.g., "lets_go_be_great", "usi", "osaic"
  url: "https://source-url.com",  // optional
  page_id: 1,  // optional
  description: "...",  // optional
  summary: "..."  // optional
})
```

### Required Relationship Structure

```cypher
// Relationships connect entities
(:Entity)-[:RELATIONSHIP_TYPE]->(:Entity)
```

### Example Data

```cypher
// Create sample entities
CREATE (s:Entity {
  name: "risk management",
  tenant: "lets_go_be_great",
  url: "https://example.com/services",
  page_id: 1
})

CREATE (r:Entity {
  name: "compliance issues",
  tenant: "lets_go_be_great",
  url: "https://example.com/risks"
})

// Create relationship
CREATE (s)-[:ADDRESSES]->(r)
```

## Verifying Your Setup

1. **Restart your development server** after adding the credentials:

   ```bash
   npm run dev
   ```

2. **Check the server logs** for Neo4j connection messages:

   - Should NOT see: "Neo4j credentials not configured"
   - Look for successful connection messages

3. **Test the Knowledge Graph UI:**

   - Open your application in a browser
   - Start a chat session
   - Click the "Knowledge Graph" button in the header
   - You should see the full graph visualization (if data is populated)
   - If empty, you'll see a blank graph (which is normal if no data exists)

4. **Check for errors:**
   - If you see "Neo4j credentials not configured", check your `.env.local`
   - If you see "Neo4j connection failed", verify your credentials and URI
   - If you see "Something went wrong", check the server console for detailed error messages

## Troubleshooting

### "Neo4j credentials not configured"

**Cause:** The required Neo4j environment variables are missing from your `.env.local` file.

**Solution:**

- Double-check that all four variables are present in `.env.local`:
  - `NEO4J_URI`
  - `NEO4J_USER`
  - `NEO4J_PASSWORD`
  - `NEO4J_DATABASE`
- Make sure there are no typos in the variable names
- Restart your development server after adding them

### "Neo4j connection failed or timed out"

**Cause:** The application can't connect to your Neo4j instance.

**Solutions:**

1. **Verify your credentials:**

   - Log into Neo4j Aura and check your instance is running
   - Confirm the URI, username, and password are correct
   - Try connecting with Neo4j Browser to test credentials

2. **Check your URI format:**

   - For Neo4j Aura, use: `neo4j+s://xxxxx.databases.neo4j.io`
   - For local Neo4j, use: `neo4j://localhost:7687`
   - Don't include the port in Aura URIs

3. **Network issues:**

   - Ensure your firewall isn't blocking the connection
   - If using VPN, try without it
   - Check if Neo4j Aura allows connections from your IP

4. **Instance status:**
   - Log into Neo4j Aura console
   - Verify the instance status is "Running" (not "Paused" or "Stopped")
   - Resume or start the instance if needed

### Connection times out after 15 seconds

**Cause:** The default timeout is too short for your network/instance.

**Solution:**

- Increase the timeout in `.env.local`:
  ```bash
  NEO4J_TIMEOUT_MS=30000  # 30 seconds
  ```

### Empty graph visualization

**Cause:** Your Neo4j database doesn't have data yet, or the data doesn't match the expected format.

**Solution:**

1. **Check if data exists:**

   - Open Neo4j Browser (from Aura console or Neo4j Desktop)
   - Run: `MATCH (n:Entity) RETURN count(n)`
   - If count is 0, you need to populate data

2. **Verify tenant names:**

   - Check that your entities have the correct `tenant` property
   - Tenant names should match: `lets_go_be_great`, `usi`, or `osaic`
   - Run: `MATCH (n:Entity) RETURN DISTINCT n.tenant`

3. **Verify data structure:**
   - Entities must have the `:Entity` label
   - Required properties: `name`, `tenant`
   - Run: `MATCH (n:Entity) RETURN n LIMIT 5` to inspect

### "SessionExpired" errors

**Cause:** Neo4j Aura free tier instances auto-pause after inactivity.

**Solution:**

- Log into Neo4j Aura console
- Resume the instance
- The app should reconnect automatically

## Security Best Practices

1. **Never commit credentials to Git:**

   - The `.env.local` file is already in `.gitignore`
   - Never add Neo4j credentials to `.env.example`

2. **Use strong passwords:**

   - Neo4j Aura generates strong passwords by default
   - If self-hosting, use a password manager to generate secure passwords

3. **Rotate credentials periodically:**

   - Change your Neo4j password every 90 days
   - Update `.env.local` when you rotate

4. **Use encrypted connections:**
   - Always use `neo4j+s://` for cloud connections
   - This ensures data is encrypted in transit

## Next Steps

After configuring Neo4j:

1. **Populate your database** with knowledge graph data following the structure in this guide
2. **Test the connection** by clicking the "Knowledge Graph" button in the UI
3. **Monitor usage** in Neo4j Aura console to track your free tier limits
4. **Set up backups** if using production data (Aura includes automated backups)

## Additional Resources

- [Neo4j Aura Documentation](https://neo4j.com/docs/aura/)
- [Neo4j Cypher Query Language](https://neo4j.com/docs/cypher-manual/current/)
- [Neo4j Driver Documentation](https://neo4j.com/docs/javascript-manual/current/)
- [Graph Database Concepts](https://neo4j.com/docs/getting-started/current/graphdb-concepts/)

## Need Help?

If you continue to experience issues:

1. Check the server console for detailed error messages
2. Verify your Neo4j instance is accessible via Neo4j Browser
3. Review the Neo4j driver logs for connection details
4. Contact support or open an issue with:
   - Error messages from the console
   - Your Neo4j instance type (Aura/self-hosted)
   - Node.js and Neo4j driver versions
