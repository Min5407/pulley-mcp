# Pulley MCP

Vercel의 [`mcp-handler`](https://vercel.com/docs/mcp/deploy-mcp-servers-to-vercel)를 사용하는 최소 Next.js MCP 서버입니다.

## 실행

```bash
npm install
npm run dev
```

Streamable HTTP 엔드포인트:

```text
http://localhost:3000/api/{token}/mcp
```

학생 계정의 Pulley Campus access token을 URL 경로에 넣습니다.

```text
http://localhost:3000/api/{access-token}/mcp
```

## Cursor 연결

프로젝트 또는 사용자 MCP 설정에 다음을 추가합니다.

```json
{
  "mcpServers": {
    "pulley": {
      "url": "http://localhost:3000/api/{access-token}/mcp"
    }
  }
}
```

현재 학생용 읽기 도구를 제공합니다.

- `whoami`
- `get_study_plan`
- `get_recent_study`
- `get_learning_status`
- `get_solved_problems`
- `get_diagnostic_results`
- `get_similar_problems`
- `list_my_pieces`
- `suggest_next_action`

모든 Pulley Campus API 요청은 MCP URL에서 받은 access token을 Bearer 토큰으로 사용합니다.
API 주소는 `PULLEY_HTHT_BASE_URL`로 바꿀 수 있으며 기본값은 staging 웹 프록시입니다.
툴 결과의 화면 이동 링크는 `PULLEY_CAMPUS_WEB_URL`을 기준으로 생성합니다.

## Vercel 배포

저장소를 Vercel 프로젝트로 연결하면 별도 서버 설정 없이 Next.js 앱으로 배포할 수 있습니다. 배포 후 MCP URL만 다음과 같이 변경합니다.

```text
https://your-project.vercel.app/api/{token}/mcp
```

## 보안 주의

URL의 토큰은 Pulley Campus API 인증에 직접 사용됩니다. URL은 브라우저 기록, 서버 로그,
프록시 및 모니터링 시스템에 남을 수 있으므로 운영 환경에서는 표준 OAuth 또는 별도 비밀
전달 방식을 사용해야 합니다.
