import { createMcpHandler } from 'mcp-handler';
import type { NextRequest } from 'next/server';
import { z } from 'zod';

type RouteContext = {
  params: Promise<{ token: string }>;
};

async function handler(request: NextRequest, { params }: RouteContext) {
  const { token } = await params;

  return createMcpHandler(
    (server) => {
      server.registerTool(
        'echo',
        {
          title: 'Echo',
          description: 'URL의 토큰과 입력한 메시지를 그대로 반환합니다.',
          inputSchema: {
            message: z.string().min(1).describe('반환할 메시지'),
          },
        },
        async ({ message }) => ({
          content: [
            {
              type: 'text',
              text: JSON.stringify({ token, message }),
            },
          ],
        })
      );
    },
    {
      serverInfo: {
        name: 'pulley-mcp',
        version: '1.0.0',
      },
    },
    {
      basePath: `/${encodeURIComponent(token)}`,
      disableSse: true,
      maxDuration: 60,
    }
  )(request);
}

export const runtime = 'nodejs';
export const maxDuration = 60;

export { handler as DELETE, handler as GET, handler as POST };
