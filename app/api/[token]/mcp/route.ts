import { createMcpHandler } from 'mcp-handler';
import type { NextRequest } from 'next/server';
import { registerPdfTool } from './tools/pdf';
import { registerProfileTool } from './tools/profile';
import { registerStudentTools } from './tools/student';

type RouteContext = {
  params: Promise<{ token: string }>;
};

async function handler(request: NextRequest, { params }: RouteContext) {
  const { token } = await params;

  return createMcpHandler(
    (server) => {
      registerPdfTool(server);
      registerProfileTool(server, token);
      registerStudentTools(server, token);
    },
    {
      serverInfo: {
        name: 'pulley-mcp',
        version: '1.0.0',
      },
    },
    {
      basePath: `/api/${encodeURIComponent(token)}`,
      disableSse: true,
      maxDuration: 60,
    }
  )(request);
}

export const runtime = 'nodejs';
export const maxDuration = 60;

export { handler as DELETE, handler as GET, handler as POST };
