const MCP_URL = 'https://mcp.myinvestor.es/mcp';

interface JsonRpcError {
  code: number;
  message: string;
}

interface JsonRpcResponse<T = any> {
  jsonrpc: '2.0';
  id: number | string;
  result?: T;
  error?: JsonRpcError;
}

export interface McpTool {
  name: string;
  description?: string;
}

let requestId = 1;

async function callMcp<T = any>(method: string, params: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch(MCP_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // The MCP streamable-HTTP transport requires both media types in Accept,
      // otherwise the server replies 406.
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: requestId++, method, params }),
    cache: 'no-store',
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`MyInvestor MCP error (${response.status}): ${body.slice(0, 300)}`);
  }

  const raw = await response.text();
  const payload = parseJsonRpcSse<T>(raw);

  if (payload.error) {
    throw new Error(`MyInvestor MCP error: ${payload.error.message}`);
  }

  return payload.result as T;
}

// The endpoint always answers as a Server-Sent Events stream — a single
// "event: message\ndata: <json>" frame — even for a plain JSON-RPC call.
function parseJsonRpcSse<T>(raw: string): JsonRpcResponse<T> {
  const dataLine = raw.split('\n').find((line) => line.startsWith('data:'));
  if (!dataLine) {
    throw new Error('Unexpected MyInvestor MCP response: no data frame found');
  }
  return JSON.parse(dataLine.slice(5).trim());
}

export async function listMyInvestorTools(): Promise<McpTool[]> {
  const result = await callMcp<{ tools: McpTool[] }>('tools/list');
  return result.tools || [];
}

export async function callMyInvestorTool<T = any>(
  name: string,
  args: Record<string, unknown>
): Promise<T> {
  return callMcp<T>('tools/call', { name, arguments: args });
}
