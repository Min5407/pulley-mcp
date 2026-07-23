import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  requestHtht,
  resolveDateRange,
  successResult,
  toMcpErrorResult,
} from '../client';
import {
  dateSchema,
  outputSchema,
  SUBJECTS,
  subjectSchema,
  type Subject,
} from '../schemas';
import { campusUrl } from '../links';
import type { LearningStatus, UnitInfo } from '../types';
import { round } from '../utils';

function normalizeUnit(unit?: UnitInfo) {
  if (!unit) {
    return null;
  }

  const totalCount = unit.totalCount ?? 0;
  const correctCount = unit.correctCount ?? 0;

  return {
    unitCode: unit.unitCode,
    unitName: unit.unitCodeName,
    subject: unit.subjectGroup,
    totalProblemCount: totalCount,
    correctProblemCount: correctCount,
    correctRate:
      totalCount > 0 ? round((correctCount / totalCount) * 100) : null,
  };
}

function normalizeLearningStatus(
  subject: Subject,
  status: LearningStatus,
  startDate: string,
  endDate: string
) {
  const problems = status.learningStatusProblemDto ?? {};
  const studyTime = status.learningStatusStudyTimeDto ?? {};
  const competency = status.learningStatusCompetencyOverviewDto ?? {};

  return {
    subject: status.subjectGroup ?? subject,
    period: { startDate, endDate },
    solvedProblemCount: problems.solvedProblemCount ?? 0,
    top10AverageSolvedProblemCount: problems.top10AvgSolvedProblemCount ?? 0,
    studyTimeSeconds: studyTime.studyTime ?? 0,
    studyTimeMinutes: round((studyTime.studyTime ?? 0) / 60),
    top10AverageStudyTimeSeconds: studyTime.top10AvgStudyTime ?? 0,
    top10AverageStudyTimeMinutes: round(
      (studyTime.top10AvgStudyTime ?? 0) / 60
    ),
    strengthUnit: normalizeUnit(competency.highAchievingUnitInfo),
    weaknessUnit: normalizeUnit(competency.needSupplementUnitInfo),
  };
}

export async function getLearningStatuses(
  token: string,
  startDate: string,
  endDate: string,
  includeExam: boolean,
  subject?: Subject
) {
  const subjects = subject
    ? [subject]
    : (
        await requestHtht<string[]>(
          token,
          '/v1/analyze/possible-subjects',
          { startDate, endDate, includeExam }
        )
      ).filter((item): item is Subject =>
        SUBJECTS.includes(item as Subject)
      );

  const statuses = await Promise.all(
    subjects.map(async (item) => {
      const status = await requestHtht<LearningStatus>(
        token,
        `/v1/analyze/learning-status/${item}`,
        { startDate, endDate, includeExam }
      );

      return normalizeLearningStatus(item, status, startDate, endDate);
    })
  );

  return {
    period: { startDate, endDate },
    includeExam,
    availableSubjects: subjects,
    statuses,
    action: {
      label: 'Pulley Campus 학습현황에서 보기',
      url: campusUrl('/main'),
    },
  };
}

export function registerLearningStatusTool(server: McpServer, token: string) {
  server.registerTool(
    'get_learning_status',
    {
      title: '학습 현황 조회',
      description:
        '기간별 문제 풀이 수, 학습 시간, 상위 10% 평균과 비교한 수치, 강점·약점 단원을 조회합니다.',
      inputSchema: {
        subject: subjectSchema
          .optional()
          .describe('생략하면 학습 데이터가 있는 모든 과목을 조회합니다.'),
        startDate: dateSchema.describe(
          '조회 시작일. 기본값은 오늘부터 29일 전입니다.'
        ),
        endDate: dateSchema.describe('조회 종료일. 기본값은 오늘입니다.'),
        includeExam: z
          .boolean()
          .default(true)
          .describe('시험 풀이 기록 포함 여부'),
      },
      outputSchema,
    },
    async ({ subject, startDate, endDate, includeExam }) => {
      try {
        const range = resolveDateRange(startDate, endDate, 29, 0);
        const data = await getLearningStatuses(
          token,
          range.startDate,
          range.endDate,
          includeExam,
          subject
        );
        return successResult(data);
      } catch (error) {
        return toMcpErrorResult(error);
      }
    }
  );
}
