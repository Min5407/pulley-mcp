import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  addDays,
  requestHtht,
  resolveDateRange,
  successResult,
  toMcpErrorResult,
  todayInKorea,
} from '../client';
import { getLearningStatuses } from '../get-learning-status';
import { normalizeRecentStudy } from '../get-recent-study';
import { normalizePlan } from '../get-study-plan';
import { dateSchema, outputSchema } from '../schemas';
import type { PlanData, RecentStudy } from '../types';

export function registerSuggestNextActionTool(
  server: McpServer,
  token: string
) {
  server.registerTool(
    'suggest_next_action',
    {
      title: '다음 학습 추천 자료 조회',
      description:
        '오늘부터의 학습 계획, 이어풀기, 최근 학습현황과 약점 단원을 한 번에 모읍니다. 최종 추천 문장은 이 구조화 데이터를 바탕으로 작성하세요.',
      inputSchema: {
        planEndDate: dateSchema.describe(
          '계획 조회 종료일. 기본값은 오늘부터 6일 뒤입니다.'
        ),
        learningLookbackDays: z
          .number()
          .int()
          .min(7)
          .max(90)
          .default(30)
          .describe('학습현황을 분석할 최근 일수'),
        includeExam: z
          .boolean()
          .default(true)
          .describe('학습현황에 시험 풀이 기록 포함 여부'),
      },
      outputSchema,
    },
    async ({ planEndDate, learningLookbackDays, includeExam }) => {
      try {
        const today = todayInKorea();
        const planRange = resolveDateRange(
          today,
          planEndDate ?? addDays(today, 6),
          0,
          6
        );
        const learningRange = {
          startDate: addDays(today, -(learningLookbackDays - 1)),
          endDate: today,
        };

        const [plan, recentStudy, learningStatus] = await Promise.all([
          requestHtht<PlanData>(token, '/v1/plan', planRange),
          requestHtht<RecentStudy[]>(token, '/v2/piece/recent-study'),
          getLearningStatuses(
            token,
            learningRange.startDate,
            learningRange.endDate,
            includeExam
          ),
        ]);

        return successResult({
          generatedAt: new Date().toISOString(),
          plan: normalizePlan(plan, planRange.startDate, planRange.endDate),
          recentStudy: normalizeRecentStudy(recentStudy),
          learningStatus,
          instruction:
            '미완료 계획, 진행 중 학습지, 약점 단원을 우선순위 재료로 사용해 사용자에게 다음 행동을 제안하세요.',
        });
      } catch (error) {
        return toMcpErrorResult(error);
      }
    }
  );
}
