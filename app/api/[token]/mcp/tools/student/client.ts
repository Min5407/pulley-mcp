const DEFAULT_HTHT_BASE_URL = 'https://app-staging.pulleycampus.com/api/htht';

type QueryValue = string | number | boolean | null | undefined;

type CommonResponse<T> = {
  data: T;
  error: unknown;
  message: string | null;
};

export class PulleyApiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = 'PulleyApiError';
  }
}

function getBaseUrl() {
  return (process.env.PULLEY_HTHT_BASE_URL ?? DEFAULT_HTHT_BASE_URL).replace(
    /\/+$/,
    ''
  );
}

function buildUrl(path: string, query?: Record<string, QueryValue>) {
  const url = new URL(`${getBaseUrl()}${path}`);

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  }

  return url;
}

function getApiErrorMessage(status: number, apiMessage?: string | null) {
  if (status === 401) {
    return '인증 토큰이 만료되었거나 올바르지 않습니다. 새 토큰으로 MCP URL을 다시 설정해 주세요.';
  }

  if (status === 403) {
    return '이 데이터에 접근할 권한이 없습니다. 학생 계정 토큰인지 확인해 주세요.';
  }

  if (status === 404) {
    return '요청한 학습 데이터를 찾지 못했습니다.';
  }

  return apiMessage
    ? `풀리 캠퍼스 API 요청에 실패했습니다. ${apiMessage} (HTTP ${status})`
    : `풀리 캠퍼스 API 요청에 실패했습니다. (HTTP ${status})`;
}

export async function requestHtht<T>(
  token: string,
  path: string,
  query?: Record<string, QueryValue>
): Promise<T> {
  try {
    const response = await fetch(buildUrl(path, query), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });

    const body = (await response
      .json()
      .catch(() => null)) as CommonResponse<T> | null;

    if (!response.ok) {
      throw new PulleyApiError(
        getApiErrorMessage(response.status, body?.message),
        response.status
      );
    }

    if (!body || !Object.prototype.hasOwnProperty.call(body, 'data')) {
      throw new PulleyApiError(
        '풀리 캠퍼스 API 응답 형식이 올바르지 않습니다.'
      );
    }

    if (body.error) {
      throw new PulleyApiError(
        body.message ?? '풀리 캠퍼스 API가 오류를 반환했습니다.'
      );
    }

    return body.data;
  } catch (error) {
    if (error instanceof PulleyApiError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'TimeoutError') {
      throw new PulleyApiError('풀리 캠퍼스 API 요청 시간이 초과되었습니다.');
    }

    throw new PulleyApiError('풀리 캠퍼스 API에 연결하지 못했습니다.');
  }
}

export function toMcpErrorResult(error: unknown) {
  const message =
    error instanceof PulleyApiError
      ? error.message
      : typeof error === 'string'
      ? error
      : '학습 데이터를 가져오는 중 알 수 없는 오류가 발생했습니다.';

  return {
    isError: true,
    content: [{ type: 'text' as const, text: message }],
  };
}

export function successResult(data: unknown) {
  const structuredContent = { data };

  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(structuredContent),
      },
    ],
    structuredContent,
  };
}

export function formatKoreanDate(date: Date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function todayInKorea() {
  return formatKoreanDate(new Date());
}

export function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00+09:00`);
  value.setUTCDate(value.getUTCDate() + days);
  return formatKoreanDate(value);
}

export function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function resolveDateRange(
  startDate: string | undefined,
  endDate: string | undefined,
  defaultPastDays: number,
  defaultFutureDays: number
) {
  const today = todayInKorea();
  const resolvedStart = startDate ?? addDays(today, -defaultPastDays);
  const resolvedEnd = endDate ?? addDays(today, defaultFutureDays);

  if (!isValidDate(resolvedStart) || !isValidDate(resolvedEnd)) {
    throw new PulleyApiError('날짜는 YYYY-MM-DD 형식으로 입력해 주세요.');
  }

  if (resolvedStart > resolvedEnd) {
    throw new PulleyApiError('시작일은 종료일보다 늦을 수 없습니다.');
  }

  return { startDate: resolvedStart, endDate: resolvedEnd };
}
