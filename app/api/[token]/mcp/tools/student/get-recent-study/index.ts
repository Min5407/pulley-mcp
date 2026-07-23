import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  requestHtht,
  successResult,
  toMcpErrorResult,
} from '../client';
import { buildRecentStudyAction } from '../links';
import { outputSchema } from '../schemas';
import type { RecentStudy } from '../types';
import { round } from '../utils';

export function normalizeRecentStudy(data: RecentStudy[]) {
  return {
    totalCount: data.length,
    items: data.map((item) => ({
      pieceId: item.pieceId,
      learningResourcePieceId: item.learningResourcePieceId,
      userCatSetId: item.userCatSetId,
      conceptChapterId: item.conceptChapterId,
      essayAssessmentId: item.essayAssessmentId,
      essayStatus: item.essayStatus,
      subject: item.subjectGroup,
      studyType: item.studyType,
      title: item.title,
      tag: item.tag,
      solvedProblemCount: item.solvedProblemCnt,
      totalProblemCount: item.totalProblemCnt,
      remainingProblemCount: Math.max(
        item.totalProblemCnt - item.solvedProblemCnt,
        0
      ),
      progressRate:
        item.totalProblemCnt > 0
          ? round((item.solvedProblemCnt / item.totalProblemCnt) * 100)
          : 0,
      correctRate: round(item.correctRate * 100),
      similarProblemCount: item.similarProblemCnt,
      starLevel: item.starLevel,
      isAssigned: item.isAssigned,
      lastSolvedAt: item.lastSolvedAt,
      action: buildRecentStudyAction(item),
    })),
  };
}

export function registerRecentStudyTool(server: McpServer, token: string) {
  server.registerTool(
    'get_recent_study',
    {
      title: '최근 학습 조회',
      description:
        '최근에 풀었거나 아직 진행 중인 학습지를 진행률, 정답률, 마지막 학습 시각과 함께 조회합니다.',
      inputSchema: {},
      outputSchema,
    },
    async () => {
      try {
        const data = await requestHtht<RecentStudy[]>(
          token,
          '/v2/piece/recent-study'
        );
        return successResult(normalizeRecentStudy(data));
      } catch (error) {
        return toMcpErrorResult(error);
      }
    }
  );
}
