import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  requestHtht,
  resolveDateRange,
  successResult,
  toMcpErrorResult,
} from '../client';
import {
  buildConceptAction,
  buildEssayAction,
  buildSolveAction,
} from '../links';
import { dateSchema, outputSchema } from '../schemas';
import type { PlanData } from '../types';

export function normalizePlan(
  data: PlanData,
  startDate: string,
  endDate: string
) {
  let totalItems = 0;
  let completedItems = 0;

  const days = (data.planList ?? []).map((plan) => {
    const pieces = (plan.pieceInfoList ?? []).map((piece) => {
      const problems = piece.problemInfoList ?? [];
      const solvedCount = problems.filter(
        (problem) => problem.problemSolvedAt
      ).length;
      const correctCount = problems.filter(
        (problem) => problem.result === 'CORRECT'
      ).length;
      const isCompleted =
        problems.length > 0 && solvedCount === problems.length;

      totalItems += 1;
      completedItems += Number(isCompleted);

      return {
        type: '학습지',
        lectureId: piece.lectureId,
        pieceId: piece.originalPieceId,
        subject: piece.subjectGroup,
        title: piece.title,
        tag: piece.tag,
        courseName: piece.name,
        place: piece.place,
        totalProblemCount: problems.length,
        solvedProblemCount: solvedCount,
        correctProblemCount: correctCount,
        remainingProblemCount: Math.max(problems.length - solvedCount, 0),
        isCompleted,
        action: buildSolveAction(
          'piece',
          piece.subjectGroup,
          piece.originalPieceId,
          isCompleted ? '문제 다시 보기' : solvedCount > 0 ? '이어서 풀기' : '문제 풀기'
        ),
      };
    });

    const concepts = (plan.conceptInfoList ?? []).map((concept) => {
      const isCompleted =
        concept.totalCount > 0 && concept.solvedCount >= concept.totalCount;

      totalItems += 1;
      completedItems += Number(isCompleted);

      return {
        type: '개념학습',
        lectureId: concept.lectureId,
        conceptChapterId: concept.conceptChapterId,
        subject: concept.subjectGroup,
        title: concept.title,
        tag: concept.tag,
        courseName: concept.name,
        place: concept.place,
        totalProblemCount: concept.totalCount,
        solvedProblemCount: concept.solvedCount,
        correctProblemCount: concept.correctCount,
        remainingProblemCount: Math.max(
          concept.totalCount - concept.solvedCount,
          0
        ),
        isCompleted,
        action: buildConceptAction(
          concept.subjectGroup,
          concept.conceptChapterId,
          isCompleted ? '개념 복습하기' : '개념 학습하기'
        ),
      };
    });

    const essays = (plan.essayInfoList ?? []).map((essay) => {
      const isCompleted =
        essay.totalCount > 0 && essay.solvedCount >= essay.totalCount;

      totalItems += 1;
      completedItems += Number(isCompleted);

      return {
        type: '서술형평가',
        essayId: essay.essayId,
        subject: essay.subjectGroup,
        title: essay.title,
        tag: essay.tag,
        totalProblemCount: essay.totalCount,
        solvedProblemCount: essay.solvedCount,
        remainingProblemCount: Math.max(
          essay.totalCount - essay.solvedCount,
          0
        ),
        isCompleted,
        action: buildEssayAction(essay.essayId, false),
      };
    });

    return {
      date: plan.date,
      items: [...pieces, ...concepts, ...essays],
    };
  });

  return {
    period: { startDate, endDate },
    summary: {
      totalItems,
      completedItems,
      incompleteItems: totalItems - completedItems,
    },
    days,
  };
}

export function registerStudyPlanTool(server: McpServer, token: string) {
  server.registerTool(
    'get_study_plan',
    {
      title: '학습 계획 조회',
      description:
        '기간별 과제와 학습 계획, 완료 여부, 남은 문제 수를 조회합니다. "이번 주 할 일", "밀린 과제" 질문에 사용하세요.',
      inputSchema: {
        startDate: dateSchema.describe(
          '조회 시작일(YYYY-MM-DD). 기본값은 오늘입니다.'
        ),
        endDate: dateSchema.describe(
          '조회 종료일(YYYY-MM-DD). 기본값은 오늘부터 6일 뒤입니다.'
        ),
      },
      outputSchema,
    },
    async ({ startDate, endDate }) => {
      try {
        const range = resolveDateRange(startDate, endDate, 0, 6);
        const data = await requestHtht<PlanData>(token, '/v1/plan', range);
        return successResult(
          normalizePlan(data, range.startDate, range.endDate)
        );
      } catch (error) {
        return toMcpErrorResult(error);
      }
    }
  );
}
