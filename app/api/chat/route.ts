import { createMCPClient } from '@ai-sdk/mcp';
import { createOpenAI } from '@ai-sdk/openai';
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  type UIMessage,
} from 'ai';
import type { NextRequest } from 'next/server';

type ChatRequestBody = {
  messages?: UIMessage[];
  token?: string;
};

function getMcpUrl(request: NextRequest, token: string) {
  const template = process.env.MCP_SERVER_URL;
  const encodedToken = encodeURIComponent(token);

  if (template) {
    return template.includes('{token}')
      ? template.replaceAll('{token}', encodedToken)
      : template;
  }

  return new URL(`/api/${encodedToken}/mcp`, request.nextUrl.origin).toString();
}

export async function POST(request: NextRequest) {
  if (!process.env.OPENAI_API_KEY) {
    return Response.json(
      { error: 'OPENAI_API_KEY가 설정되지 않았습니다.' },
      { status: 503 }
    );
  }

  const body = (await request.json()) as ChatRequestBody;
  const token = body.token?.trim();

  if (!token) {
    return Response.json(
      { error: 'MCP 연결에 사용할 토큰을 입력해 주세요.' },
      { status: 400 }
    );
  }

  if (!Array.isArray(body.messages)) {
    return Response.json(
      { error: '올바른 채팅 메시지가 필요합니다.' },
      { status: 400 }
    );
  }

  let mcpClient: Awaited<ReturnType<typeof createMCPClient>> | undefined;
  let closed = false;
  const closeMcpClient = async () => {
    if (closed || !mcpClient) return;
    closed = true;
    await mcpClient.close();
  };

  try {
    mcpClient = await createMCPClient({
      transport: {
        type: 'http',
        url: getMcpUrl(request, token),
      },
      clientName: 'pulley-chat',
    });

    const tools = await mcpClient.tools();
    const openai = createOpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const result = streamText({
      model: openai(process.env.OPENAI_MODEL ?? 'gpt-4.1-mini'),
      system: [
        '당신은 Pulley MCP 도구를 사용할 수 있는 유용한 AI 어시스턴트입니다.',
        '사용자의 요청에 MCP 도구가 도움이 되면 적절한 도구를 호출하세요.',
        '도구 실행 결과를 사용자가 이해하기 쉽게 설명하세요.',
        '도구 결과에 action 또는 actions의 label과 url이 있으면 관련 항목 설명에 클릭 가능한 Markdown 링크로 제공하세요. 도구가 반환하지 않은 화면 URL을 임의로 만들지 마세요.',
        '사용자가 PDF 생성을 요청하면 필요한 도구를 먼저 실행한 뒤, 그 결과를 구조화된 GitHub Flavored Markdown으로 작성하여 반드시 create_pdf 도구를 호출하세요.',
        '백그라운드에서 작업하거나 나중에 완료하겠다고 약속하지 마세요. 현재 응답 안에서 도구 호출을 완료하세요.',
        'create_pdf 호출이 완료되면 자동으로 열리는 전체 화면 미리보기와 PDF 다운로드 버튼을 안내하세요.',
        mcpClient.instructions,
      ]
        .filter(Boolean)
        .join('\n'),
      messages: await convertToModelMessages(body.messages, { tools }),
      tools,
      stopWhen: stepCountIs(8),
      onFinish: closeMcpClient,
      onError: () => {
        void closeMcpClient();
      },
    });

    return result.toUIMessageStreamResponse({
      onError: (error) =>
        error instanceof Error
          ? error.message
          : '응답을 생성하는 중 오류가 발생했습니다.',
    });
  } catch (error) {
    await closeMcpClient();
    console.error('Chat request failed:', error);

    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'MCP 서버 또는 OpenAI에 연결하지 못했습니다.',
      },
      { status: 500 }
    );
  }
}

export const runtime = 'nodejs';
export const maxDuration = 60;
