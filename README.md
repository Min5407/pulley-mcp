# Pulley MCP

Vercel의 [`mcp-handler`](https://vercel.com/docs/mcp/deploy-mcp-servers-to-vercel)를 사용하는 최소 Next.js MCP 서버입니다.

## 실행

```bash
npm install
npm run dev
```

Streamable HTTP 엔드포인트:

```text
http://localhost:3000/{token}/mcp
```

예를 들어 `company-demo` 토큰을 사용할 경우:

```text
http://localhost:3000/company-demo/mcp
```

## Cursor 연결

프로젝트 또는 사용자 MCP 설정에 다음을 추가합니다.

```json
{
  "mcpServers": {
    "pulley": {
      "url": "http://localhost:3000/company-demo/mcp"
    }
  }
}
```

연결 후 `echo` 도구를 호출하면 URL에서 받은 `token`과 입력한 `message`를 반환합니다.

## Vercel 배포

저장소를 Vercel 프로젝트로 연결하면 별도 서버 설정 없이 Next.js 앱으로 배포할 수 있습니다. 배포 후 MCP URL만 다음과 같이 변경합니다.

```text
https://your-project.vercel.app/{token}/mcp
```

## 보안 주의

현재 구현은 요청된 대로 인증과 토큰 검증을 하지 않습니다. URL의 `token`은 단순히 도구로 전달되는 값이며 접근 제어 수단이 아닙니다. 실제 회사 토큰을 사용하기 전에는 URL이 로그와 모니터링 시스템에 남을 수 있다는 점을 고려하고, 검증 또는 별도 비밀 관리 방식을 추가해야 합니다.
