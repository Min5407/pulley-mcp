import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  requestHtht,
  successResult,
  toMcpErrorResult,
} from '../student/client';

const majorInfoSchema = z
  .object({
    majorId: z.number().int().describe('전공 고유 ID'),
    majorName: z.string().describe('전공명'),
  })
  .describe('사용자의 전공 정보');

const hthtUserInfoSchema = z
  .object({
    hthtUniversityUserId: z.number().int().describe('HTHT 대학 사용자 고유 ID'),
    studentId: z.string().nullable().describe('학번. 학생이 아니면 null'),
    facultyId: z.number().int().nullable().describe('교직원 ID. 없으면 null'),
    name: z.string().describe('사용자 이름'),
    cellphone: z.string().nullable().describe('휴대전화 번호. 없으면 null'),
    accountEmail: z.string().email().describe('계정 이메일 주소'),
    role: z.string().describe('사용자 권한 역할'),
    type: z.string().describe('사용자 유형'),
    entryType: z.string().nullable().describe('입학 유형. 없으면 null'),
    majorInfo: majorInfoSchema.nullable().describe('전공 정보. 없으면 null'),
    subjectGroup: z
      .unknown()
      .nullable()
      .describe('사용자에게 연결된 과목 그룹 정보. 없으면 null'),
  })
  .describe('현재 로그인한 HTHT 사용자 정보');

const hthtUniversityInfoSchema = z
  .object({
    hthtUniversityId: z.number().int().describe('HTHT 대학 고유 ID'),
    hthtUniversityName: z.string().describe('대학명'),
    schoolId: z.number().int().describe('연결된 학교 고유 ID'),
    tutorSystemName: z
      .string()
      .nullable()
      .describe('대학에서 사용하는 튜터 시스템 명칭'),
    testName: z.string().nullable().describe('현재 진단평가 명칭'),
    type: z.string().describe('교육기관 유형'),
    showEvaluation: z.boolean().describe('평가 메뉴 노출 여부'),
    showEssayTab: z.boolean().describe('에세이 탭 노출 여부'),
    evaluationOption: z.string().describe('평가 노출 옵션'),
    emblemSvgUrl: z
      .string()
      .url()
      .nullable()
      .describe('대학 엠블럼 SVG 이미지 URL'),
  })
  .describe('현재 사용자가 소속된 HTHT 대학 정보');

const metadataSchema = z
  .object({
    isMajorRecommendActivated: z
      .boolean()
      .describe('전공 추천 기능 활성화 여부'),
    showEvaluation: z.boolean().describe('평가 메뉴 노출 여부'),
    showEssayTab: z.boolean().describe('에세이 탭 노출 여부'),
    evaluationOption: z.string().describe('평가 노출 옵션'),
  })
  .describe('사용자 화면 및 기능 설정 메타데이터');

const profileDataSchema = z
  .object({
    hthtUserInfo: hthtUserInfoSchema.describe('로그인 사용자 정보'),
    hthtUniversityInfo:
      hthtUniversityInfoSchema.describe('사용자 소속 대학 정보'),
    loginPageInfo: z
      .unknown()
      .nullable()
      .describe('로그인 페이지 설정 정보. 없으면 null'),
    metadata: metadataSchema.describe('프로필 관련 기능 설정'),
  })
  .describe('현재 사용자 프로필 API 데이터');

const whoamiSchema = z.object({
  name: z.string(),
  studentId: z.string().nullable(),
  role: z.string(),
  type: z.string(),
  major: majorInfoSchema.nullable(),
  university: z.object({
    id: z.number().int(),
    name: z.string(),
    type: z.string(),
  }),
  subjectGroup: z.unknown().nullable(),
});

export function registerProfileTool(server: McpServer, token: string) {
  server.registerTool(
    'whoami',
    {
      title: '내 프로필 조회',
      description:
        '현재 MCP URL의 토큰으로 로그인한 사용자의 이름, 학번, 전공, 역할과 소속 대학을 조회합니다.',
      inputSchema: {},
      outputSchema: {
        data: whoamiSchema,
      },
    },
    async () => {
      try {
        const profile = await requestHtht<unknown>(
          token,
          '/v1/auth/profile'
        );
        const result = profileDataSchema.safeParse(profile);

        if (!result.success) {
          const issues = result.error.issues
            .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
            .join(', ');

          return toMcpErrorResult(
            `프로필 API 응답 형식이 올바르지 않습니다. ${issues}`
          );
        }

        const { hthtUserInfo, hthtUniversityInfo } = result.data;
        return successResult({
          name: hthtUserInfo.name,
          studentId: hthtUserInfo.studentId,
          role: hthtUserInfo.role,
          type: hthtUserInfo.type,
          major: hthtUserInfo.majorInfo,
          university: {
            id: hthtUniversityInfo.hthtUniversityId,
            name: hthtUniversityInfo.hthtUniversityName,
            type: hthtUniversityInfo.type,
          },
          subjectGroup: hthtUserInfo.subjectGroup,
        });
      } catch (error) {
        return toMcpErrorResult(error);
      }
    }
  );
}
