import type { Subject } from './schemas';

export type ProblemInfo = {
  result?: string | null;
  problemSolvedAt?: string | null;
};

type PlanPiece = {
  lectureId: number;
  subjectGroup: Subject;
  name?: string;
  place?: string;
  originalPieceId: number;
  title: string;
  tag?: string;
  createdAt?: string;
  problemInfoList?: ProblemInfo[];
};

type PlanConcept = {
  lectureId: number;
  conceptChapterId: number;
  subjectGroup: Subject;
  name?: string;
  place?: string;
  title: string;
  tag?: string;
  totalCount: number;
  solvedCount: number;
  correctCount: number;
};

type PlanEssay = {
  essayId: number;
  subjectGroup: Subject;
  title: string;
  tag?: string;
  totalCount: number;
  solvedCount: number;
};

export type PlanData = {
  hthtUniversityUserId: number;
  planList: Array<{
    date: string;
    pieceInfoList?: PlanPiece[];
    conceptInfoList?: PlanConcept[];
    essayInfoList?: PlanEssay[];
  }>;
};

export type RecentStudy = {
  pieceId: number;
  learningResourcePieceId?: number;
  userCatSetId?: number;
  conceptChapterId?: number;
  essayAssessmentId?: number;
  essayStatus?: string;
  subjectGroup: Subject;
  starLevel?: number | null;
  studyType: string;
  title: string;
  tag?: string;
  solvedProblemCnt: number;
  totalProblemCnt: number;
  similarProblemCnt: number;
  correctRate: number;
  isAssigned: boolean;
  lastSolvedAt: string;
};

export type UnitInfo = {
  unitCode?: string;
  unitCodeName?: string;
  totalCount?: number;
  correctCount?: number;
  subjectGroup?: Subject;
};

export type LearningStatus = {
  subjectGroup?: Subject;
  learningStatusProblemDto?: {
    solvedProblemCount?: number;
    top10AvgSolvedProblemCount?: number;
  };
  learningStatusStudyTimeDto?: {
    studyTime?: number;
    top10AvgStudyTime?: number;
  };
  learningStatusCompetencyOverviewDto?: {
    highAchievingUnitInfo?: UnitInfo;
    needSupplementUnitInfo?: UnitInfo;
  };
};

type SolvedProblem = {
  problemId: number;
  unitCode?: string;
  unitCodeName?: string;
  level?: number;
  solvedAt?: string | null;
  resultType?: string | null;
  generateType?: string;
};

export type SolvedProblemGroup = {
  solvedDate: string;
  pieceList?: Array<{
    userCatSetId?: number | null;
    pieceId?: number | null;
    title: string;
    tag?: string;
    problemList?: SolvedProblem[];
  }>;
};

export type PieceList = {
  totalCount: number;
  pieceList?: Array<{
    pieceId: number;
    subjectGroup: Subject;
    title: string;
    tag?: string;
    lastSolvedAt?: string;
    createdAt: string;
    pieceType: string;
    problemInfoList?: ProblemInfo[];
  }>;
};

export type SimilarProblem = {
  problemId: number;
  level: number;
  correctRate: number;
  selectionCount: number;
  type: string;
  unitCode: string;
  unitCodeName: string;
  problemImg?: string;
  audioUrl?: string | null;
};
