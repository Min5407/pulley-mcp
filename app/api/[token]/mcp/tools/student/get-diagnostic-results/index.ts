import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  requestHtht,
  successResult,
  toMcpErrorResult,
} from '../client';
import { campusUrl } from '../links';
import { outputSchema } from '../schemas';

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord {
  return value && typeof value === 'object' ? (value as UnknownRecord) : {};
}

function asRecords(value: unknown) {
  return Array.isArray(value) ? value.map(asRecord) : [];
}

function normalizeDiagnosticList(data: unknown) {
  return asRecords(data).map((item) => ({
    universityCatGroupId: item.universityCatGroupId,
    groupName: item.universityCatGroupName,
    catSetId: item.catSetId,
    catSetName: item.catSetName,
    status: item.status,
    periodStatus: item.periodStatus,
    lastRound: item.lastRound,
    isConceptCertified: item.isConceptCertified,
    isMajorRequired: item.isMajorRequiredCatSet,
    startedAt: item.startedAt,
    endedAt: item.endedAt,
    action: item.catSetId
      ? {
          label: '진단평가 상세 보기',
          url: campusUrl('/main/cat', {
            catSetId: item.catSetId as number,
          }),
        }
      : null,
  }));
}

function normalizeCatResult(value: unknown) {
  const result = asRecord(value);

  return {
    userCatSetId: result.userCatSetId,
    catSetId: result.catSetId,
    catSetName: result.catSetName,
    subject: result.catSetSubjectGroup,
    detailSubjectName: result.catSetDetailSubjectName,
    isPass: result.isPass,
    userScore: result.userPoint,
    averageScore: result.catSetAveragePoint,
    userAchievementLevel: result.userAchievementLevel,
    averageAchievementLevel: result.catSetAverageAchievementLevel,
    strongestField: {
      name: result.highFieldName,
      achievementLevel: result.highFieldAchievementLevel,
    },
    weakestField: {
      name: result.lowFieldName,
      achievementLevel: result.lowFieldAchievementLevel,
    },
    rankInGrade: result.rankInGrade,
    userCountInGrade: result.userCountInGrade,
    percentileInGrade: result.percentileInGrade,
    rankInAssessment: result.rankInCatSet,
    userCountInAssessment: result.userCountInCatSet,
    percentileInAssessment: result.percentileInCatSet,
    comment: result.comment,
    achievements: asRecords(result.achievements).map((item) => ({
      fieldName: item.fieldName,
      achievementLevel: item.achievementLevel,
      averageAchievementLevel: item.avgAchievementLevelInSet,
      isPass: item.isPass,
    })),
    problems: asRecords(result.problems).map((item) => ({
      userCatProblemId: item.userCatProblemId,
      index: item.index,
      isCorrect: item.isCorrect,
      correctRate: item.correctRate,
      level: item.level,
    })),
    actions: result.userCatSetId
      ? [
          {
            label: '진단평가 결과 보기',
            url: campusUrl(`/cat/result/${result.userCatSetId}`),
          },
          {
            label: '진단평가 문제 리뷰하기',
            url: campusUrl(`/cat/review/${result.userCatSetId}`),
          },
        ]
      : [],
  };
}

function normalizeDiagnosticDetail(data: unknown) {
  const detail = asRecord(data);
  const assessment = asRecord(detail.universityCatSetDetail);

  return {
    assessment: {
      catSetId: assessment.id,
      name: assessment.name,
      subject: assessment.subjectGroup,
      detailSubjectName: assessment.detailSubjectName,
      startedAt: assessment.startedAt,
      endedAt: assessment.endedAt,
      isPeriodEnd: assessment.isPeriodEnd,
      isAllFinished: assessment.isAllFinished,
      minRequiredMinutes: assessment.minRequiredMinutes,
      maxRequiredMinutes: assessment.maxRequiredMinutes,
      minProblemCount: assessment.minProblemCount,
      maxProblemCount: assessment.maxProblemCount,
      isConceptRecommended: assessment.isConceptRecommended,
      action: assessment.id
        ? {
            label: '진단평가 상세 보기',
            url: campusUrl('/main/cat', {
              catSetId: assessment.id as number,
            }),
          }
        : null,
    },
    latestResult: normalizeCatResult(detail.recentCatResult),
    attempts: asRecords(detail.applyHistories).map((item) => ({
      userCatSetId: item.userCatSetId,
      round: item.round,
      achievementLevel: item.achievementLevel,
      startedAt: item.startedAt,
      isFinished: item.isFinished,
      recommendedConceptProgress: item.recommendedConceptCountInfo,
      actions: item.userCatSetId
        ? [
            {
              label: '결과 보기',
              url: campusUrl(`/cat/result/${item.userCatSetId}`),
            },
            {
              label: '문제 리뷰하기',
              url: campusUrl(`/cat/review/${item.userCatSetId}`),
            },
          ]
        : [],
    })),
  };
}

export function registerDiagnosticResultsTool(
  server: McpServer,
  token: string
) {
  server.registerTool(
    'get_diagnostic_results',
    {
      title: '진단평가 결과 조회',
      description:
        '진단평가 목록 또는 평가별·응시별 상세 결과를 조회합니다. ID를 생략하면 목록, catSetId를 주면 평가 상세, userCatSetId를 주면 특정 응시 결과를 반환합니다.',
      inputSchema: {
        catSetId: z
          .number()
          .int()
          .positive()
          .optional()
          .describe('진단평가 ID'),
        userCatSetId: z
          .number()
          .int()
          .positive()
          .optional()
          .describe('사용자 진단평가 응시 ID. catSetId보다 우선합니다.'),
        periodCondition: z
          .enum(['ALL', 'BEFORE', 'PROGRESSING', 'END'])
          .default('ALL')
          .describe('목록 조회 시 평가 기간 필터'),
        statusCondition: z
          .enum(['ALL', 'BEFORE', 'PROGRESSING', 'END'])
          .default('ALL')
          .describe('목록 조회 시 응시 상태 필터'),
      },
      outputSchema,
    },
    async ({
      catSetId,
      userCatSetId,
      periodCondition,
      statusCondition,
    }) => {
      try {
        if (userCatSetId) {
          const data = await requestHtht<unknown>(
            token,
            '/v1/cat/user-set/result',
            { userCatSetId }
          );
          return successResult({
            type: 'attempt_result',
            result: normalizeCatResult(data),
          });
        }

        if (catSetId) {
          const data = await requestHtht<unknown>(
            token,
            `/v1/cat/set/${catSetId}/user-result`
          );
          return successResult({
            type: 'assessment_detail',
            ...normalizeDiagnosticDetail(data),
          });
        }

        const data = await requestHtht<unknown>(
          token,
          '/v1/university-cat',
          { periodCondition, statusCondition }
        );
        const assessments = normalizeDiagnosticList(data);
        return successResult({
          type: 'assessment_list',
          totalCount: assessments.length,
          assessments,
        });
      } catch (error) {
        return toMcpErrorResult(error);
      }
    }
  );
}
