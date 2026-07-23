import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerDiagnosticResultsTool } from './get-diagnostic-results';
import { registerLearningStatusTool } from './get-learning-status';
import { registerRecentStudyTool } from './get-recent-study';
import { registerSimilarProblemsTool } from './get-similar-problems';
import { registerSolvedProblemsTool } from './get-solved-problems';
import { registerStudyPlanTool } from './get-study-plan';
import { registerMyPiecesTool } from './list-my-pieces';
import { registerSuggestNextActionTool } from './suggest-next-action';

export function registerStudentTools(server: McpServer, token: string) {
  registerStudyPlanTool(server, token);
  registerRecentStudyTool(server, token);
  registerLearningStatusTool(server, token);
  registerSolvedProblemsTool(server, token);
  registerDiagnosticResultsTool(server, token);
  registerSimilarProblemsTool(server, token);
  registerMyPiecesTool(server, token);
  registerSuggestNextActionTool(server, token);
}
