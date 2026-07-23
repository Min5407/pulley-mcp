import { z } from 'zod';

export const SUBJECTS = [
  'MATH',
  'ENGLISH',
  'SCIENCE',
  'JAPANESE',
  'KOREAN',
  'MEDICINE',
  'NATIVE_KOREAN',
  'IT',
  'BIZ_ECO',
  'SOCIETY',
  'ETC',
] as const;

export const PIECE_TYPES = [
  'EXAM',
  'RECOMMEND',
  'BASIC_T',
  'BASIC_S',
  'WRONG_NOTE',
] as const;

export type Subject = (typeof SUBJECTS)[number];

export const subjectSchema = z
  .enum(SUBJECTS)
  .describe('과목 그룹. 예: MATH, ENGLISH, SCIENCE');

export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .describe('조회 날짜(YYYY-MM-DD). 생략하면 도구별 기본 기간을 사용합니다.');

export const outputSchema = {
  data: z.unknown().describe('LLM 사용에 맞게 정리한 풀리 캠퍼스 학습 데이터'),
};
