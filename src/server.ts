#!/usr/bin/env node

import * as path from 'node:path';
import * as os from 'node:os';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

// codeguard — code review
import { RuleEngine } from '@mrzadexinho/codeguard/dist/rules/engine.js';
import { registerReviewTools } from '@mrzadexinho/codeguard/dist/mcp/tools/review-tools.js';
import { registerAnalysisTools } from '@mrzadexinho/codeguard/dist/mcp/tools/analysis-tools.js';

// scanline — security scanning
import { registerScanTools } from '@mrzadexinho/scanline/dist/mcp/tools/scan-tools.js';
import { registerSarifTools } from '@mrzadexinho/scanline/dist/mcp/tools/sarif-tools.js';

// migratoor — migration safety
import { registerMigrationTools } from '@mrzadexinho/migratoor/dist/mcp/tools/migration-tools.js';
import { registerRuleTools } from '@mrzadexinho/migratoor/dist/mcp/tools/rule-tools.js';

// docguard — API drift detection
import { registerDriftTools } from '@mrzadexinho/docguard/dist/mcp/tools/drift-tools.js';
import { registerRouteTools } from '@mrzadexinho/docguard/dist/mcp/tools/route-tools.js';

// orchestr8 — agent coordination
import { SQLiteBackend } from 'orchestr8-mcp/dist/memory/sqlite-backend.js';
import { VectorBackend } from 'orchestr8-mcp/dist/memory/vector-backend.js';
import { HybridBackend } from 'orchestr8-mcp/dist/memory/hybrid-backend.js';
import { registerMemoryTools } from 'orchestr8-mcp/dist/mcp/tools/memory-tools.js';
import { registerCoordinatorTools } from 'orchestr8-mcp/dist/mcp/tools/coordinator-tools.js';
import { registerRouterTools } from 'orchestr8-mcp/dist/mcp/tools/router-tools.js';
import { registerLearningTools } from 'orchestr8-mcp/dist/mcp/tools/learning-tools.js';
import { registerBusTools } from 'orchestr8-mcp/dist/mcp/tools/bus-tools.js';

function getDataDir(): string {
  const envDir = process.env['DEVSHIELD_DATA_DIR'];
  if (envDir) return envDir;
  return path.join(os.homedir(), '.devshield');
}

async function main() {
  const server = new McpServer({
    name: 'devshield',
    version: '0.1.0',
  });

  // --- codeguard ---
  const engine = new RuleEngine();
  registerReviewTools(server, engine);
  registerAnalysisTools(server, engine);

  // --- scanline ---
  registerScanTools(server);
  registerSarifTools(server);

  // --- migratoor ---
  registerMigrationTools(server);
  registerRuleTools(server);

  // --- docguard ---
  registerDriftTools(server);
  registerRouteTools(server);

  // --- orchestr8 ---
  const dataDir = getDataDir();
  const dbPath = path.join(dataDir, 'memory.db');
  const sqlite = new SQLiteBackend({ databasePath: dbPath });
  const vector = new VectorBackend();
  const memory = new HybridBackend(sqlite, vector);

  registerMemoryTools(server, memory);
  registerCoordinatorTools(server);
  registerRouterTools(server);
  registerLearningTools(server);
  registerBusTools(server);

  // Graceful shutdown
  const shutdown = async () => {
    await memory.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  // Connect
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('devshield MCP server running — code review, security scanning, migration safety, API drift detection, agent coordination');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
