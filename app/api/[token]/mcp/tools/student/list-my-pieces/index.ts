import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  requestHtht,
  successResult,
  toMcpErrorResult,
} from '../client';
import { buildSolveAction } from '../links';
import {
  outputSchema,
  PIECE_TYPES,
  subjectSchema,
} from '../schemas';
import type { PieceList } from '../types';
import { round } from '../utils';

export function registerMyPiecesTool(server: McpServer, token: string) {
  server.registerTool(
    'list_my_pieces',
    {
      title: '내 학습지 목록',
      description:
        '내 학습지를 과목과 유형별로 조회합니다. 오답노트, 시험, 추천 학습지 등의 목록과 진행 상태를 반환합니다.',
      inputSchema: {
        subject: subjectSchema,
        pieceType: z.enum(PIECE_TYPES).describe('조회할 학습지 유형'),
        page: z.number().int().min(0).default(0).describe('페이지 번호'),
        size: z
          .number()
          .int()
          .min(1)
          .max(50)
          .default(20)
          .describe('페이지당 항목 수'),
      },
      outputSchema,
    },
    async ({ subject, pieceType, page, size }) => {
      try {
        const data = await requestHtht<PieceList>(
          token,
          `/v1/piece/${subject}`,
          { pieceType, page, size }
        );

        return successResult({
          subject,
          pieceType,
          page,
          size,
          totalCount: data.totalCount,
          pieces: (data.pieceList ?? []).map((piece) => {
            const problems = piece.problemInfoList ?? [];
            const solvedCount = problems.filter(
              (problem) => problem.problemSolvedAt
            ).length;

            return {
              pieceId: piece.pieceId,
              subject: piece.subjectGroup,
              pieceType: piece.pieceType,
              title: piece.title,
              tag: piece.tag,
              createdAt: piece.createdAt,
              lastSolvedAt: piece.lastSolvedAt,
              totalProblemCount: problems.length,
              solvedProblemCount: solvedCount,
              progressRate:
                problems.length > 0
                  ? round((solvedCount / problems.length) * 100)
                  : null,
              action: buildSolveAction(
                piece.pieceType === 'WRONG_NOTE' ? 'wrong-note' : 'piece',
                piece.subjectGroup,
                piece.pieceId,
                solvedCount > 0 ? '이어서 보기' : '학습 시작하기'
              ),
            };
          }),
        });
      } catch (error) {
        return toMcpErrorResult(error);
      }
    }
  );
}
