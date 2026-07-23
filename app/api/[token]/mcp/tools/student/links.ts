import type { Subject } from './schemas';

const DEFAULT_CAMPUS_WEB_URL = 'https://app-staging.pulleycampus.com';

type RecentStudyLinkInput = {
  pieceId: number;
  learningResourcePieceId?: number;
  userCatSetId?: number;
  conceptChapterId?: number;
  essayAssessmentId?: number;
  essayStatus?: string;
  subjectGroup: Subject;
  studyType: string;
  solvedProblemCnt: number;
  totalProblemCnt: number;
};

export type CampusAction = {
  label: string;
  url: string;
};

export function campusUrl(
  path: string,
  query?: Record<string, string | number | undefined>
) {
  const baseUrl = (
    process.env.PULLEY_CAMPUS_WEB_URL ?? DEFAULT_CAMPUS_WEB_URL
  ).replace(/\/+$/, '');
  const url = new URL(path, `${baseUrl}/`);

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== '') {
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

export function buildSolveAction(
  source: 'piece' | 'recent-study' | 'wrong-note',
  subject: Subject,
  pieceId: number,
  label: string
): CampusAction {
  return {
    label,
    url: campusUrl(`/solve/${source}/${subject}/${pieceId}`),
  };
}

export function buildConceptAction(
  subject: Subject,
  conceptChapterId: number,
  label: string
): CampusAction {
  return {
    label,
    url: campusUrl(
      `/concept-library/${subject.toLowerCase()}/${conceptChapterId}/concept-learning`
    ),
  };
}

export function buildEssayAction(
  essayAssessmentId: number,
  isInProgress: boolean
): CampusAction {
  return {
    label: isInProgress ? '서술형 이어 풀기' : '서술형 리뷰하기',
    url: isInProgress
      ? campusUrl(`/essay/${essayAssessmentId}/solve`)
      : campusUrl(`/essay/${essayAssessmentId}/review`, { from: '/main' }),
  };
}

export function buildRecentStudyAction(
  item: RecentStudyLinkInput
): CampusAction | null {
  const isCompleted =
    item.totalProblemCnt > 0 &&
    item.solvedProblemCnt >= item.totalProblemCnt;
  const isStarted = item.solvedProblemCnt > 0;

  switch (item.studyType) {
    case 'CONCEPT':
      return item.conceptChapterId
        ? buildConceptAction(
            item.subjectGroup,
            item.conceptChapterId,
            isCompleted ? '개념 복습하기' : '개념 이어서 학습하기'
          )
        : null;
    case 'LEARNING_RESOURCE':
      return item.learningResourcePieceId
        ? {
            label: isCompleted ? '학습자료 복습하기' : '학습자료 이어서 보기',
            url: campusUrl(
              `/lecture/${item.subjectGroup.toLowerCase()}/${item.learningResourcePieceId}/concept-learning`
            ),
          }
        : null;
    case 'CAT':
      return item.userCatSetId
        ? {
            label: '진단평가 리뷰하기',
            url: campusUrl(`/cat/review/${item.userCatSetId}`),
          }
        : null;
    case 'ESSAY':
      return item.essayAssessmentId
        ? buildEssayAction(
            item.essayAssessmentId,
            item.essayStatus === 'IN_PROGRESS_STARTED'
          )
        : null;
    default:
      return buildSolveAction(
        'recent-study',
        item.subjectGroup,
        item.pieceId,
        isCompleted ? '문제 다시 보기' : isStarted ? '이어서 풀기' : '문제 풀기'
      );
  }
}
