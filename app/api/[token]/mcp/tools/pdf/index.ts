import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

const pdfOutputSchema = {
  type: z.literal('markdown_document'),
  filename: z.string(),
  title: z.string(),
  markdown: z.string(),
};

function normalizeFilename(filename: string) {
  const normalized = filename
    .trim()
    .replace(/[/\\?%*:|"<>]/g, '-')
    .replace(/\s+/g, '-');

  const base = normalized || 'document';
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

export function registerPdfTool(server: McpServer) {
  server.registerTool(
    'create_pdf',
    {
      title: 'Create PDF',
      description:
        'Prepares a downloadable PDF document from GitHub Flavored Markdown. ' +
        'Call this tool whenever the user asks to make, export, or save something as a PDF. ' +
        'Gather any required data with other tools first, then write the complete result as polished Markdown. ' +
        'Use headings, lists, tables, blockquotes, and emphasis where useful. Do not use raw HTML.',
      inputSchema: {
        filename: z
          .string()
          .min(1)
          .max(100)
          .describe('PDF file name, for example study-report.pdf'),
        title: z.string().min(1).max(200).describe('Document title'),
        markdown: z
          .string()
          .min(1)
          .max(20_000)
          .describe(
            'Complete GitHub Flavored Markdown document, starting with an H1 title and including all tool results'
          ),
      },
      outputSchema: pdfOutputSchema,
    },
    async ({ filename, title, markdown }) => {
      const document = {
        type: 'markdown_document' as const,
        filename: normalizeFilename(filename),
        title,
        markdown,
      };

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(document),
          },
        ],
        structuredContent: document,
      };
    }
  );
}
