import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  requestHtht,
  resolveDateRange,
  successResult,
  toMcpErrorResult,
} from '../client';
import { buildSolveAction, campusUrl } from '../links';
import {
  dateSchema,
  outputSchema,
  subjectSchema,
  type Subject,
} from '../schemas';
import type { SolvedProblemGroup } from '../types';

function normalizeSolvedProblems(
  data: SolvedProblemGroup[],
  subject: Subject
) {
  let problemCount = 0;

  const days = data.map((day) => ({
    solvedDate: day.solvedDate,
    pieces: (day.pieceList ?? []).map((piece) => {
      const problems = (piece.problemList ?? []).map((problem) => ({
        problemId: problem.problemId,
        unitCode: problem.unitCode,
        unitName: problem.unitCodeName,
        level: problem.level,
        solvedAt: problem.solvedAt,
        result: problem.resultType,
        generateType: problem.generateType,
      }));

      problemCount += problems.length;

      return {
        pieceId: piece.pieceId,
        userCatSetId: piece.userCatSetId,
        title: piece.title,
        tag: piece.tag,
        problems,
        action: piece.userCatSetId
          ? {
              label: '진단평가 풀이 리뷰하기',
              url: campusUrl(`/cat/review/${piece.userCatSetId}`),
            }
          : piece.pieceId
            ? buildSolveAction(
                'recent-study',
                subject,
                piece.pieceId,
                '풀이 다시 보기'
              )
            : null,
      };
    }),
  }));

  return { problemCount, days };
}

export function registerSolvedProblemsTool(server: McpServer, token: string) {
  server.registerTool(
    'get_solved_problems',
    {
      title: '풀이 이력 조회',
      description:
        '기간별 정답 또는 오답 풀이 이력을 날짜·학습지·단원별로 조회합니다. 문제 이미지와 정답은 제외해 응답을 간결하게 유지합니다.',
      inputSchema: {
        subject: subjectSchema,
        result: z
          .enum(['ALL', 'CORRECT', 'INCORRECT'])
          .default('ALL')
          .describe('정답/오답 필터. ALL이면 두 종류를 모두 조회합니다.'),
        startDate: dateSchema.describe(
          '조회 시작일. 기본값은 오늘부터 6일 전입니다.'
        ),
        endDate: dateSchema.describe('조회 종료일. 기본값은 오늘입니다.'),
      },
      outputSchema,
    },
    async ({ subject, result, startDate, endDate }) => {
      try {
        const range = resolveDateRange(startDate, endDate, 6, 0);
        const fetchResult = (resultRequestType: 'CORRECT' | 'INCORRECT') =>
          requestHtht<SolvedProblemGroup[]>(
            token,
            `/v1/user/problem/${subject}/solved`,
            { ...range, resultRequestType }
          );

        if (result === 'ALL') {
          const [correct, incorrect] = await Promise.all([
            fetchResult('CORRECT'),
            fetchResult('INCORRECT'),
          ]);
          return successResult({
            subject,
            period: range,
            correct: normalizeSolvedProblems(correct, subject),
            incorrect: normalizeSolvedProblems(incorrect, subject),
          });
        }

        const data = await fetchResult(result);
        return successResult({
          subject,
          result,
          period: range,
          ...normalizeSolvedProblems(data, subject),
        });
      } catch (error) {
        return toMcpErrorResult(error);
      }
    }
  );
}
