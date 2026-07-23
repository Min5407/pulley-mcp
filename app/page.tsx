'use client';

import { useChat } from '@ai-sdk/react';
import {
  getToolName,
  isToolUIPart,
  type DynamicToolUIPart,
  type ToolUIPart,
} from 'ai';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import styles from './page.module.css';
import {
  getStructuredToolData,
  hasToolVisualization,
  ToolVisualization,
} from './tool-visualization';

const suggestions = [
  {
    label: '지금 무엇을 공부하면 좋을까?',
    prompt:
      '오늘부터 이번 주까지의 계획, 최근 이어풀기와 약점 단원을 확인해서 지금 무엇을 공부하면 좋을지 추천해줘.',
  },
  {
    label: '이번 주에 밀린 과제 확인하기',
    prompt:
      '오늘부터 이번 주까지의 학습 계획을 확인하고 아직 완료하지 못한 과제를 날짜순으로 알려줘.',
  },
  {
    label: '최근 학습 진행률 확인하기',
    prompt:
      '최근에 공부한 학습지와 아직 진행 중인 학습지를 진행률, 정답률과 함께 알려줘.',
  },
  {
    label: '내 학습 강점과 약점 분석하기',
    prompt:
      '최근 30일 동안의 전체 과목 학습 현황을 확인하고 문제 풀이 수, 학습 시간, 강점과 약점 단원을 분석해줘.',
  },
  {
    label: '최근 수학 오답 돌아보기',
    prompt: '최근 7일 동안 수학에서 틀린 문제를 날짜와 단원별로 정리해줘.',
  },
  {
    label: '진단평가 결과 확인하기',
    prompt:
      '내 진단평가 목록을 확인하고 가장 최근에 완료한 평가 결과와 약한 영역을 알려줘.',
  },
  {
    label: '내 오답노트 목록 보기',
    prompt: '내 수학 오답노트 학습지 목록을 최근 생성된 순서로 보여줘.',
  },
  {
    label: '내 프로필 확인하기',
    prompt: '현재 로그인한 내 프로필, 학번, 전공과 소속 대학을 알려줘.',
  },
];

type MarkdownDocument = {
  type: 'markdown_document';
  filename: string;
  title: string;
  markdown: string;
};

function formatValue(value: unknown) {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function isMarkdownDocument(value: unknown): value is MarkdownDocument {
  if (!value || typeof value !== 'object') return false;

  const document = value as Partial<MarkdownDocument>;
  return (
    document.type === 'markdown_document' &&
    typeof document.filename === 'string' &&
    typeof document.title === 'string' &&
    typeof document.markdown === 'string'
  );
}

function getMarkdownDocument(value: unknown): MarkdownDocument | undefined {
  if (isMarkdownDocument(value)) return value;
  if (!value || typeof value !== 'object') return undefined;

  const result = value as {
    structuredContent?: unknown;
    content?: Array<{ type?: string; text?: string }>;
  };

  if (isMarkdownDocument(result.structuredContent)) {
    return result.structuredContent;
  }

  const text = result.content?.find((item) => item.type === 'text')?.text;
  if (!text) return undefined;

  try {
    const parsed = JSON.parse(text) as unknown;
    return isMarkdownDocument(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function DocumentModal({
  document,
  onClose,
}: {
  document: MarkdownDocument;
  onClose: () => void;
}) {
  const [downloadState, setDownloadState] = useState<
    'idle' | 'downloading' | 'error'
  >('idle');
  const documentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousOverflow = window.document.body.style.overflow;
    window.document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const download = async () => {
    if (!documentRef.current) return;
    setDownloadState('downloading');

    try {
      const { default: html2pdf } = await import('html2pdf.js');
      await html2pdf()
        .set({
          filename: document.filename,
          margin: [12, 12, 12, 12],
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
          },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        })
        .from(documentRef.current)
        .save();
      setDownloadState('idle');
    } catch {
      setDownloadState('error');
    }
  };

  return (
    <div
      className={styles.documentModal}
      role='dialog'
      aria-modal='true'
      aria-labelledby='document-title'
    >
      <header className={styles.documentToolbar}>
        <div>
          <span>Markdown preview</span>
          <strong id='document-title'>{document.title}</strong>
        </div>
        <div className={styles.documentActions}>
          {downloadState === 'error' && (
            <span className={styles.downloadError}>
              다운로드에 실패했습니다.
            </span>
          )}
          <button
            type='button'
            className={styles.closeButton}
            onClick={onClose}
          >
            닫기
          </button>
          <button
            type='button'
            className={styles.downloadButton}
            onClick={() => void download()}
            disabled={downloadState === 'downloading'}
          >
            {downloadState === 'downloading'
              ? 'PDF 만드는 중…'
              : 'PDF 다운로드'}
          </button>
        </div>
      </header>
      <div className={styles.documentViewport}>
        <article ref={documentRef} className={styles.markdownDocument}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {document.markdown}
          </ReactMarkdown>
        </article>
      </div>
    </div>
  );
}

function ToolPart({
  part,
  onPreview,
}: {
  part: ToolUIPart | DynamicToolUIPart;
  onPreview: (id: string, document: MarkdownDocument) => void;
}) {
  const toolName = getToolName(part);
  const isDone = part.state === 'output-available';
  const isError = part.state === 'output-error';
  const markdownDocument = isDone
    ? getMarkdownDocument(part.output)
    : undefined;
  const structuredData = isDone
    ? getStructuredToolData(part.output)
    : undefined;
  const hasVisualization = hasToolVisualization(toolName, structuredData);

  return (
    <details
      className={styles.toolCard}
      open={isError || !!markdownDocument || hasVisualization}
    >
      <summary>
        <span className={styles.toolIcon}>⌁</span>
        <span>{toolName}</span>
        <span className={styles.toolState}>
          {isDone ? '완료' : isError ? '오류' : '실행 중'}
        </span>
      </summary>
      <div className={styles.toolBody}>
        {!markdownDocument && 'input' in part && part.input !== undefined && (
          <>
            <span>입력</span>
            <pre>{formatValue(part.input)}</pre>
          </>
        )}
        {isDone && (
          <>
            <span>결과</span>
            {markdownDocument ? (
              <div className={styles.pdfResult}>
                <div className={styles.pdfBadge}>MD</div>
                <div>
                  <strong>{markdownDocument.title}</strong>
                  <span>{markdownDocument.filename}</span>
                </div>
                <button
                  type='button'
                  onClick={() => onPreview(part.toolCallId, markdownDocument)}
                >
                  전체 화면 보기
                </button>
              </div>
            ) : hasVisualization ? (
              <>
                <ToolVisualization toolName={toolName} data={structuredData} />
                <details className={styles.rawResult}>
                  <summary>원본 데이터 보기</summary>
                  <pre>{formatValue(part.output)}</pre>
                </details>
              </>
            ) : (
              <pre>{formatValue(part.output)}</pre>
            )}
          </>
        )}
        {isError && <p className={styles.toolError}>{part.errorText}</p>}
      </div>
    </details>
  );
}

export default function Home() {
  const [input, setInput] = useState('');
  const [token, setToken] = useState(
    'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJCMjgwMzYzIiwicm9sZXMiOiJST0xFX1VTRVIiLCJpYXQiOjE3ODM5OTA5NjYsImV4cCI6MTc4NDg1NDk2Nn0.-9QMwRNDoi64qHGQwJrCqYUm2szpJGeCiANL2ja7VTo'
  );
  const [validationError, setValidationError] = useState('');
  const [selectedPreview, setSelectedPreview] = useState<
    { id: string; document: MarkdownDocument } | undefined
  >();
  const [dismissedDocumentIds, setDismissedDocumentIds] = useState<Set<string>>(
    () => new Set()
  );
  const { messages, sendMessage, status, stop, error } = useChat();
  const isWorking = status === 'submitted' || status === 'streaming';

  const documentPreviews = useMemo(() => {
    const previews: Array<{ id: string; document: MarkdownDocument }> = [];

    for (const message of messages) {
      for (const part of message.parts) {
        if (!isToolUIPart(part) || part.state !== 'output-available') {
          continue;
        }

        const document = getMarkdownDocument(part.output);
        if (!document) continue;

        previews.push({ id: part.toolCallId, document });
      }
    }

    return previews;
  }, [messages]);

  const preview =
    selectedPreview ??
    documentPreviews.findLast(({ id }) => !dismissedDocumentIds.has(id));

  const closePreview = () => {
    if (!preview) return;

    setSelectedPreview(undefined);
    setDismissedDocumentIds((current) => {
      const next = new Set(current);
      next.add(preview.id);
      return next;
    });
  };

  const submitText = async (text: string) => {
    const message = text.trim();
    const mcpToken = token.trim();

    if (!message || isWorking) return;
    if (!mcpToken) {
      setValidationError('MCP 토큰을 입력해 주세요.');
      return;
    }

    setValidationError('');
    setInput('');
    await sendMessage({ text: message }, { body: { token: mcpToken } });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitText(input);
  };

  return (
    <main className={styles.page}>
      <section className={styles.chatShell}>
        <header className={styles.header}>
          <div className={styles.brand}>
            <div className={styles.logo}>P</div>
            <div>
              <h1>Pulley Chat</h1>
              <p>OpenAI · Remote MCP</p>
            </div>
          </div>
          <label className={styles.tokenField}>
            <span>MCP token</span>
            <input
              aria-label='MCP token'
              value={token}
              onChange={(event) => {
                setToken(event.target.value);
                setValidationError('');
              }}
              placeholder='demo'
              disabled={isWorking}
            />
          </label>
        </header>

        <div className={styles.messages} aria-live='polite'>
          {messages.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.sparkle}>✦</div>
              <h2>MCP 도구와 대화해 보세요</h2>
              <p>
                OpenAI가 요청을 이해하고 배포된 Pulley MCP의 도구를 선택해
                실행합니다.
              </p>
              <div className={styles.suggestions}>
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion.label}
                    type='button'
                    onClick={() => void submitText(suggestion.prompt)}
                  >
                    {suggestion.label}
                    <span>↗</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className={styles.messageList}>
              {messages.map((message) => (
                <article
                  key={message.id}
                  className={`${styles.message} ${
                    message.role === 'user'
                      ? styles.userMessage
                      : styles.assistantMessage
                  }`}
                >
                  <div className={styles.avatar}>
                    {message.role === 'user' ? '나' : 'P'}
                  </div>
                  <div className={styles.messageContent}>
                    <span className={styles.author}>
                      {message.role === 'user' ? 'You' : 'Pulley'}
                    </span>
                    {message.parts.map((part, index) => {
                      if (part.type === 'text') {
                        return (
                          <div key={index} className={styles.messageText}>
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={{
                                a: (props) => (
                                  <a
                                    {...props}
                                    target='_blank'
                                    rel='noreferrer'
                                  />
                                ),
                              }}
                            >
                              {part.text}
                            </ReactMarkdown>
                          </div>
                        );
                      }

                      if (isToolUIPart(part)) {
                        return (
                          <ToolPart
                            key={index}
                            part={part}
                            onPreview={(id, document) =>
                              setSelectedPreview({ id, document })
                            }
                          />
                        );
                      }

                      return null;
                    })}
                  </div>
                </article>
              ))}
              {status === 'submitted' && (
                <div className={styles.thinking}>
                  <span />
                  <span />
                  <span />
                </div>
              )}
            </div>
          )}
        </div>

        <footer className={styles.composerArea}>
          {(validationError || error) && (
            <p className={styles.errorMessage}>
              {validationError || error?.message}
            </p>
          )}
          <form className={styles.composer} onSubmit={handleSubmit}>
            <textarea
              aria-label='메시지'
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder='Pulley에게 무엇이든 물어보세요'
              rows={1}
              disabled={isWorking}
            />
            {isWorking ? (
              <button
                className={styles.stopButton}
                type='button'
                onClick={stop}
                aria-label='응답 중지'
              >
                ■
              </button>
            ) : (
              <button
                className={styles.sendButton}
                type='submit'
                disabled={!input.trim()}
                aria-label='메시지 보내기'
              >
                ↑
              </button>
            )}
          </form>
          <p className={styles.hint}>Enter로 전송 · Shift + Enter로 줄바꿈</p>
        </footer>
      </section>
      {preview && (
        <DocumentModal document={preview.document} onClose={closePreview} />
      )}
    </main>
  );
}
