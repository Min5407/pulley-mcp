'use client';

import type { CSSProperties, ReactNode } from 'react';
import styles from './page.module.css';

type UnknownRecord = Record<string, unknown>;

const VISUALIZED_TOOLS = new Set([
  'get_study_plan',
  'get_recent_study',
  'get_learning_status',
  'get_solved_problems',
  'get_diagnostic_results',
  'get_similar_problems',
  'list_my_pieces',
  'suggest_next_action',
]);

const SUBJECT_LABELS: Record<string, string> = {
  MATH: '수학',
  ENGLISH: '영어',
  SCIENCE: '과학',
  JAPANESE: '일본어',
  KOREAN: '한국어',
  MEDICINE: '의학·보건·체육',
  NATIVE_KOREAN: '국어',
  IT: 'IT·소프트웨어',
  BIZ_ECO: '경영·경제·회계',
  SOCIETY: '사회',
  ETC: '기타',
};

function asRecord(value: unknown): UnknownRecord {
  return value && typeof value === 'object'
    ? (value as UnknownRecord)
    : {};
}

function asRecords(value: unknown) {
  return Array.isArray(value) ? value.map(asRecord) : [];
}

function asNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function asText(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function percent(value: number, max: number) {
  return `${Math.max(4, Math.min(100, (value / Math.max(max, 1)) * 100))}%`;
}

function formatMetric(value: number, unit = '') {
  return `${new Intl.NumberFormat('ko-KR', {
    maximumFractionDigits: 1,
  }).format(value)}${unit}`;
}

export function getStructuredToolData(value: unknown): unknown {
  const result = asRecord(value);
  const structuredContent = asRecord(result.structuredContent);

  if (Object.prototype.hasOwnProperty.call(structuredContent, 'data')) {
    return structuredContent.data;
  }

  if (Object.prototype.hasOwnProperty.call(result, 'data')) {
    return result.data;
  }

  const content = Array.isArray(result.content) ? result.content : [];
  const textItem = content
    .map(asRecord)
    .find((item) => item.type === 'text' && typeof item.text === 'string');

  if (typeof textItem?.text === 'string') {
    try {
      return getStructuredToolData(JSON.parse(textItem.text));
    } catch {
      return undefined;
    }
  }

  return undefined;
}

export function hasToolVisualization(toolName: string, data: unknown) {
  if (!VISUALIZED_TOOLS.has(toolName)) return false;

  const value = asRecord(data);

  switch (toolName) {
    case 'get_study_plan':
      return Object.keys(asRecord(value.summary)).length > 0;
    case 'get_recent_study':
      return asRecords(value.items).length > 0;
    case 'get_learning_status':
      return asRecords(value.statuses).length > 0;
    case 'get_solved_problems':
      return (
        Object.keys(asRecord(value.correct)).length > 0 ||
        Object.keys(asRecord(value.incorrect)).length > 0 ||
        asRecords(value.days).length > 0
      );
    case 'get_diagnostic_results':
      return (
        Object.keys(asRecord(value.result)).length > 0 ||
        Object.keys(asRecord(value.latestResult)).length > 0
      );
    case 'get_similar_problems':
      return asRecords(value.problems).length > 0;
    case 'list_my_pieces':
      return asRecords(value.pieces).some(
        (piece) => typeof piece.progressRate === 'number'
      );
    case 'suggest_next_action':
      return (
        Object.keys(asRecord(asRecord(value.plan).summary)).length > 0 ||
        asRecords(asRecord(value.recentStudy).items).length > 0 ||
        asRecords(asRecord(value.learningStatus).statuses).length > 0
      );
    default:
      return false;
  }
}

function ChartSection({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.chartSection}>
      <header className={styles.chartHeader}>
        <strong>{title}</strong>
        {subtitle && <span>{subtitle}</span>}
      </header>
      {children}
    </section>
  );
}

function ComparisonBars({
  title,
  primary,
  benchmark,
  unit,
}: {
  title: string;
  primary: number;
  benchmark: number;
  unit?: string;
}) {
  const max = Math.max(primary, benchmark, 1);

  return (
    <div className={styles.comparisonChart}>
      <strong>{title}</strong>
      <div className={styles.barRow}>
        <span>나</span>
        <div className={styles.barTrack}>
          <i
            className={styles.primaryBar}
            style={{ width: percent(primary, max) }}
          />
        </div>
        <b>{formatMetric(primary, unit)}</b>
      </div>
      <div className={styles.barRow}>
        <span>상위 10%</span>
        <div className={styles.barTrack}>
          <i
            className={styles.benchmarkBar}
            style={{ width: percent(benchmark, max) }}
          />
        </div>
        <b>{formatMetric(benchmark, unit)}</b>
      </div>
    </div>
  );
}

function ProgressRow({
  label,
  value,
  meta,
}: {
  label: string;
  value: number;
  meta?: string;
}) {
  const safeValue = Math.max(0, Math.min(100, value));

  return (
    <div className={styles.progressItem}>
      <div>
        <span title={label}>{label}</span>
        <b>{meta ?? `${formatMetric(safeValue)}%`}</b>
      </div>
      <div className={styles.progressTrack}>
        <i style={{ width: `${safeValue}%` }} />
      </div>
    </div>
  );
}

function PlanChart({ value }: { value: unknown }) {
  const plan = asRecord(value);
  const summary = asRecord(plan.summary);
  const total = asNumber(summary.totalItems);
  const completed = asNumber(summary.completedItems);
  const completionRate = total > 0 ? (completed / total) * 100 : 0;
  const days = asRecords(plan.days);

  return (
    <ChartSection
      title='학습 계획 진행률'
      subtitle={`${formatMetric(completed)} / ${formatMetric(total)}개 완료`}
    >
      <div className={styles.planOverview}>
        <div
          className={styles.progressRing}
          style={
            {
              '--chart-progress': `${completionRate * 3.6}deg`,
            } as CSSProperties
          }
        >
          <div>
            <strong>{Math.round(completionRate)}%</strong>
            <span>완료</span>
          </div>
        </div>
        <div className={styles.dayChart}>
          {days.map((day, index) => {
            const items = asRecords(day.items);
            const dayCompleted = items.filter(
              (item) => item.isCompleted === true
            ).length;
            const rate =
              items.length > 0 ? (dayCompleted / items.length) * 100 : 0;

            return (
              <ProgressRow
                key={`${asText(day.date)}-${index}`}
                label={asText(day.date, `Day ${index + 1}`)}
                value={rate}
                meta={`${dayCompleted}/${items.length}`}
              />
            );
          })}
        </div>
      </div>
    </ChartSection>
  );
}

function RecentStudyChart({ value }: { value: unknown }) {
  const items = asRecords(asRecord(value).items).slice(0, 6);
  if (items.length === 0) return null;

  return (
    <ChartSection title='최근 학습 진행률' subtitle={`최근 ${items.length}개`}>
      <div className={styles.progressList}>
        {items.map((item, index) => (
          <ProgressRow
            key={`${asText(item.title)}-${index}`}
            label={asText(item.title, '제목 없는 학습')}
            value={asNumber(item.progressRate)}
            meta={`${formatMetric(asNumber(item.progressRate))}% · 정답률 ${formatMetric(asNumber(item.correctRate))}%`}
          />
        ))}
      </div>
    </ChartSection>
  );
}

function LearningStatusChart({ value }: { value: unknown }) {
  const root = asRecord(value);
  const statuses = asRecords(root.statuses);
  if (statuses.length === 0) return null;

  return (
    <ChartSection
      title='학습현황 비교'
      subtitle={`${asText(asRecord(root.period).startDate)} ~ ${asText(asRecord(root.period).endDate)}`}
    >
      <div className={styles.subjectChartGrid}>
        {statuses.map((status, index) => {
          const subject = asText(status.subject, '과목');
          const weakness = asRecord(status.weaknessUnit);
          const strength = asRecord(status.strengthUnit);
          const weaknessName = asText(weakness.unitName);
          const strengthName = asText(strength.unitName);

          return (
            <article
              className={styles.subjectChart}
              key={`${subject}-${index}`}
            >
              <h4>{SUBJECT_LABELS[subject] ?? subject}</h4>
              <ComparisonBars
                title='푼 문제'
                primary={asNumber(status.solvedProblemCount)}
                benchmark={asNumber(status.top10AverageSolvedProblemCount)}
                unit='문제'
              />
              <ComparisonBars
                title='학습 시간'
                primary={asNumber(status.studyTimeMinutes)}
                benchmark={asNumber(status.top10AverageStudyTimeMinutes)}
                unit='분'
              />
              {(weaknessName || strengthName) && (
                <div className={styles.unitSummary}>
                  {strengthName && (
                    <span className={styles.strengthUnit}>
                      강점 · {strengthName}
                    </span>
                  )}
                  {weaknessName && (
                    <span className={styles.weaknessUnit}>
                      보완 · {weaknessName}
                    </span>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </ChartSection>
  );
}

function SolvedProblemsChart({ value }: { value: unknown }) {
  const data = asRecord(value);
  const correct = asRecord(data.correct);
  const incorrect = asRecord(data.incorrect);

  if (Object.keys(correct).length || Object.keys(incorrect).length) {
    const correctCount = asNumber(correct.problemCount);
    const incorrectCount = asNumber(incorrect.problemCount);
    const total = correctCount + incorrectCount;

    return (
      <ChartSection title='풀이 결과 비율' subtitle={`총 ${total}문제`}>
        <div className={styles.resultSplit}>
          <div style={{ flex: Math.max(correctCount, 0.1) }}>
            정답 {correctCount}
          </div>
          <div style={{ flex: Math.max(incorrectCount, 0.1) }}>
            오답 {incorrectCount}
          </div>
        </div>
      </ChartSection>
    );
  }

  const days = asRecords(data.days);
  if (days.length === 0) return null;
  const counts = days.map((day) =>
    asRecords(day.pieces).reduce(
      (sum, piece) => sum + asRecords(piece.problems).length,
      0
    )
  );
  const max = Math.max(...counts, 1);

  return (
    <ChartSection title='날짜별 풀이 문제'>
      <div className={styles.progressList}>
        {days.map((day, index) => (
          <ProgressRow
            key={`${asText(day.solvedDate)}-${index}`}
            label={asText(day.solvedDate)}
            value={(counts[index] / max) * 100}
            meta={`${counts[index]}문제`}
          />
        ))}
      </div>
    </ChartSection>
  );
}

function DiagnosticChart({ value }: { value: unknown }) {
  const data = asRecord(value);
  const result =
    data.type === 'attempt_result'
      ? asRecord(data.result)
      : asRecord(data.latestResult);
  if (Object.keys(result).length === 0) return null;

  const achievements = asRecords(result.achievements);

  return (
    <ChartSection title='진단평가 결과'>
      <ComparisonBars
        title='평가 점수'
        primary={asNumber(result.userScore)}
        benchmark={asNumber(result.averageScore)}
        unit='점'
      />
      {achievements.length > 0 && (
        <div className={styles.progressList}>
          {achievements.slice(0, 8).map((item, index) => (
            <ProgressRow
              key={`${asText(item.fieldName)}-${index}`}
              label={asText(item.fieldName, `영역 ${index + 1}`)}
              value={asNumber(item.achievementLevel)}
              meta={`${formatMetric(asNumber(item.achievementLevel))}점`}
            />
          ))}
        </div>
      )}
    </ChartSection>
  );
}

function SimilarProblemsChart({ value }: { value: unknown }) {
  const problems = asRecords(asRecord(value).problems);
  if (problems.length === 0) return null;

  const levelCounts = [1, 2, 3, 4, 5].map(
    (level) =>
      problems.filter((problem) => asNumber(problem.level) === level).length
  );
  const max = Math.max(...levelCounts, 1);

  return (
    <ChartSection title='유사문제 난이도 분포'>
      <div className={styles.levelChart}>
        {levelCounts.map((count, index) => (
          <div key={index}>
            <b>{count}</b>
            <i style={{ height: percent(count, max) }} />
            <span>Lv.{index + 1}</span>
          </div>
        ))}
      </div>
    </ChartSection>
  );
}

function PiecesChart({ value }: { value: unknown }) {
  const pieces = asRecords(asRecord(value).pieces).slice(0, 8);
  const measurable = pieces.filter(
    (piece) => typeof piece.progressRate === 'number'
  );
  if (measurable.length === 0) return null;

  return (
    <ChartSection title='학습지 진행률'>
      <div className={styles.progressList}>
        {measurable.map((piece, index) => (
          <ProgressRow
            key={`${asText(piece.title)}-${index}`}
            label={asText(piece.title, '제목 없는 학습지')}
            value={asNumber(piece.progressRate)}
          />
        ))}
      </div>
    </ChartSection>
  );
}

export function ToolVisualization({
  toolName,
  data,
}: {
  toolName: string;
  data: unknown;
}) {
  switch (toolName) {
    case 'get_study_plan':
      return <PlanChart value={data} />;
    case 'get_recent_study':
      return <RecentStudyChart value={data} />;
    case 'get_learning_status':
      return <LearningStatusChart value={data} />;
    case 'get_solved_problems':
      return <SolvedProblemsChart value={data} />;
    case 'get_diagnostic_results':
      return <DiagnosticChart value={data} />;
    case 'get_similar_problems':
      return <SimilarProblemsChart value={data} />;
    case 'list_my_pieces':
      return <PiecesChart value={data} />;
    case 'suggest_next_action': {
      const suggestion = asRecord(data);
      return (
        <div className={styles.compositeCharts}>
          <PlanChart value={suggestion.plan} />
          <RecentStudyChart value={suggestion.recentStudy} />
          <LearningStatusChart value={suggestion.learningStatus} />
        </div>
      );
    }
    default:
      return null;
  }
}
