// Server-safe public interface of the goal-plan feature (route handlers and pages).

export type { PlannerPlan, PlannerTaskDraft } from "./schema.ts";
export {
  handleCreateGoal,
  handleDecideApproval,
  handleGetAgentRun,
  handleGetGoal,
  handleGetTemplate,
  handleListAgentRuns,
  handleListApprovals,
  handleListTasks,
  handlePlanGoal,
  handleSteerGoal,
} from "./server/handlers.ts";
export type { NewGoalContext } from "./server/service.ts";
export {
  decideApproval,
  getNewGoalContext,
  PlanError,
  toApproval,
  toTask,
} from "./server/service.ts";
