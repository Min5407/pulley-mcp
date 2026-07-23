import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  requestHtht,
  successResult,
  toMcpErrorResult,
} from '../client';
import { outputSchema, subjectSchema } from '../schemas';
import type { SimilarProblem } from '../types';

export function registerSimilarProblemsTool(
  server: McpServer,
  token: string
) {
  server.registerTool(
    'get_similar_problems',
    {
      title: '유사문제 조회',
      description:
        '약점 단원 코드에 해당하는 유사문제를 조회합니다. 학습 추천용이며 기존 문제 ID를 제외할 수 있습니다.',
      inputSchema: {
        subject: subjectSchema,
        unitCode: z.string().min(1).describe('조회할 단원 코드'),
        excludedProblemIds: z
          .array(z.number().int().positive())
          .max(100)
          .default([])
          .describe('결과에서 제외할 기존 문제 ID 목록'),
        level: z
          .number()
          .int()
          .min(1)
          .max(5)
          .optional()
          .describe('원하는 난이도(1~5)'),
        levelRequestType: z
          .enum(['EASIER', 'SIMILAR', 'HARDER'])
          .optional()
          .describe('난이도 비교 방식. API 지원 계정에서만 사용됩니다.'),
      },
      outputSchema,
    },
    async ({
      subject,
      unitCode,
      excludedProblemIds,
      level,
      levelRequestType,
    }) => {
      try {
        const data = await requestHtht<SimilarProblem[]>(
          token,
          `/v1/problem/${subject.toLowerCase()}/similar`,
          {
            unitCode,
            excludedProblemIdList: excludedProblemIds.join(','),
            level,
            levelRequestType,
          }
        );

        return successResult({
          subject,
          unitCode,
          totalCount: data.length,
          problems: data.map((problem) => ({
            problemId: problem.problemId,
            unitCode: problem.unitCode,
            unitName: problem.unitCodeName,
            level: problem.level,
            correctRate: problem.correctRate,
            answerType: problem.type,
            selectionCount: problem.selectionCount,
            problemImageUrl: problem.problemImg,
            audioUrl: problem.audioUrl,
          })),
        });
      } catch (error) {
        return toMcpErrorResult(error);
      }
    }
  );
}
