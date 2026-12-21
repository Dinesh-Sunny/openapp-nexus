import { randomUUID } from "node:crypto";
import { ApprovalError, type ApprovalStore } from "./approvals.ts";
import { ID_PREFIX, UNGATED_KIND } from "./config.ts";
import {
  gapOf,
  isClosed,
  isHeld,
  type LoopCounters,
  overCreditCap,
  stopBeforeCheckIn,
} from "./rails.ts";
import type {
  AgentRun,
  Clock,
  Executor,
  Goal,
  Planner,
  ProposedAction,
  RunStep,
  StopReason,
} from "./types.ts";

export interface GoalLoopDeps {
  planner: Planner;
  executor: Executor;
  approvals: ApprovalStore;
  clock: Clock;
  agentId: string;
  modelVersion: string;
  promptVersion: string;
}

export type CheckInResult =
  | { kind: "stopped"; goal: Goal; stopReason: StopReason }
  | { kind: "closed"; goal: Goal }
  | { kind: "ran"; goal: Goal; run: AgentRun };

interface Attempt {
  step: RunStep;
  gain: number;
  waiting: boolean;
  outputId?: string;
}

/**
 * One Goal's loop. The planner (model) only proposes; this class decides
 * whether anything runs, and stops on the contract's stop rules.
 */
export class GoalLoop {
  #goal: Goal;
  readonly #rules: string[] = [];
  readonly #counters: LoopCounters = { checkIns: 0, checkInsWithoutGain: 0 };
  readonly #runs: AgentRun[] = [];
  private readonly deps: GoalLoopDeps;

  constructor(goal: Goal, deps: GoalLoopDeps) {
    this.#goal = goal;
    this.deps = deps;
  }

  get goal(): Goal {
    return this.#goal;
  }

  get runs(): readonly AgentRun[] {
    return this.#runs;
  }

  /** steerGoal: owner rules reach every later plan. */
  steer(rule: string): void {
    this.#rules.push(rule);
  }

  /** pauseGoal / stopRun scope=goal: the owner's stop always wins, even mid Check-in. */
  pause(): void {
    if (isClosed(this.#goal)) return;
    this.#goal = { ...this.#goal, status: "paused" };
  }

  async checkIn(): Promise<CheckInResult> {
    // Done or archived Goals stay exactly as the owner or the target left them.
    if (isClosed(this.#goal)) return { kind: "closed", goal: this.#goal };

    const now = this.deps.clock.now();
    const stop = stopBeforeCheckIn(this.#goal, this.#counters, now);
    if (stop) return this.#stop(stop);

    this.#counters.checkIns += 1;
    const run = this.#startRun(now);
    let plan: Awaited<ReturnType<Planner["plan"]>>;
    const planStarted = performance.now();
    try {
      plan = await this.deps.planner.plan({
        goal: this.#goal,
        gap: gapOf(this.#goal),
        rules: this.#rules,
        checkInNumber: this.#counters.checkIns,
      });
    } catch (error) {
      this.#finishRun(run, { status: "failed", failureClass: "retryable" });
      throw error;
    }

    if (overCreditCap(this.#goal, plan.actions)) {
      this.#finishRun(run, {
        status: "failed",
        failureClass: "failed_closed",
        nextPlan: plan.nextPlan,
      });
      return this.#stop("credit_cap");
    }

    // The planner's own model call is the first step of the trace.
    const planStep: RunStep = {
      action: `Planned ${plan.actions.length} ${plan.actions.length === 1 ? "action" : "actions"}`,
      because: plan.nextPlan?.slice(0, 200) || "Check-in plan",
      kind: "model",
      durationMs: Math.round(performance.now() - planStarted),
      occurredAt: now.toISOString(),
    };
    const attempts: Attempt[] = [];
    for (const action of plan.actions) {
      // Re-check before every action: a pause while the planner or executor was busy wins.
      if (isHeld(this.#goal)) break;
      attempts.push(await this.#attempt(action, run.id));
    }

    const gain = attempts.reduce((sum, attempt) => sum + attempt.gain, 0);
    const waiting = attempts.some((attempt) => attempt.waiting);
    this.#applyGain(gain, waiting, now);
    const finished = this.#finishRun(run, {
      status: isHeld(this.#goal) ? "stopped" : waiting ? "waiting" : "done",
      nextPlan: plan.nextPlan,
      steps: [planStep, ...attempts.map((attempt) => attempt.step)],
      outputIds: attempts.flatMap((attempt) =>
        attempt.outputId ? [attempt.outputId] : [],
      ),
    });
    return { kind: "ran", goal: this.#goal, run: finished };
  }

  async #attempt(action: ProposedAction, runId: string): Promise<Attempt> {
    const started = performance.now();
    const attempt = await this.#attemptOnce(action, runId);
    const durationMs = Math.round(performance.now() - started);
    const kind: RunStep["kind"] = attempt.waiting ? "wait" : "tool";
    return { ...attempt, step: { ...attempt.step, kind, durationMs } };
  }

  async #attemptOnce(action: ProposedAction, runId: string): Promise<Attempt> {
    const now = this.deps.clock.now();
    const base = {
      action: action.what,
      because: action.because,
      occurredAt: now.toISOString(),
    };
    const spaceId = this.#goal.spaceId;

    // Allowlist: everything except a draft needs a consumed Approval for this exact action.
    if (action.kind !== UNGATED_KIND) {
      const usable = this.deps.approvals.findUsable(spaceId, action, now);
      if (!usable) {
        const approval =
          this.deps.approvals.pendingFor(spaceId, action, now) ??
          this.deps.approvals.request(spaceId, runId, action, now);
        return {
          step: { ...base, receipt: { type: "approval", id: approval.id } },
          gain: 0,
          waiting: true,
        };
      }
      try {
        this.deps.approvals.consume(usable.id, spaceId, action, runId, now);
      } catch (error) {
        if (error instanceof ApprovalError)
          return {
            step: { ...base, because: error.message },
            gain: 0,
            waiting: false,
          };
        throw error;
      }
    }

    let result: Awaited<ReturnType<Executor["execute"]>>;
    try {
      result = await this.deps.executor.execute(action, {
        spaceId,
        runId,
        now,
      });
    } catch (error) {
      // A refused gated call is a failed step, not a waiting one and not a lost run.
      if (error instanceof ApprovalError)
        return {
          step: { ...base, because: error.message },
          gain: 0,
          waiting: false,
        };
      throw error;
    }
    const step: RunStep = result.outputId
      ? { ...base, receipt: { type: "output", id: result.outputId } }
      : base;
    return {
      step,
      gain: result.gain,
      waiting: false,
      ...(result.outputId ? { outputId: result.outputId } : {}),
    };
  }

  /** A Check-in that only waited on the owner is not counted as "no progress". */
  #applyGain(gain: number, waiting: boolean, now: Date): void {
    if (gain > 0) this.#counters.checkInsWithoutGain = 0;
    else if (!waiting) this.#counters.checkInsWithoutGain += 1;
    const progress = (this.#goal.progress?.value ?? 0) + gain;
    this.#goal = {
      ...this.#goal,
      // Never overwrite the owner's pause.
      status: isHeld(this.#goal) ? this.#goal.status : "running",
      progress: { unit: this.#goal.target.unit, value: progress },
      lastCheckInAt: now.toISOString(),
    };
  }

  #stop(stopReason: StopReason): CheckInResult {
    const status = stopReason === "target_reached" ? "done" : "paused";
    this.#goal = { ...this.#goal, status, stopReason };
    return { kind: "stopped", goal: this.#goal, stopReason };
  }

  #startRun(now: Date): AgentRun {
    const at = now.toISOString();
    return {
      id: `${ID_PREFIX.run}${randomUUID().slice(0, 8)}`,
      spaceId: this.#goal.spaceId,
      agentId: this.deps.agentId,
      kind: "plan",
      subject: { type: "goal", id: this.#goal.id },
      modelVersion: this.deps.modelVersion,
      promptVersion: this.deps.promptVersion,
      status: "running",
      gapAtStart: gapOf(this.#goal),
      startedAt: at,
      createdAt: at,
      updatedAt: at,
      etag: "1",
    };
  }

  #finishRun(
    run: AgentRun,
    end: Pick<AgentRun, "status"> &
      Partial<
        Pick<AgentRun, "failureClass" | "nextPlan" | "steps" | "outputIds">
      >,
  ): AgentRun {
    const at = this.deps.clock.now().toISOString();
    const finished: AgentRun = {
      ...run,
      ...end,
      updatedAt: at,
      etag: "2",
      ...(end.status === "waiting" ? {} : { endedAt: at }),
    };
    this.#runs.push(finished);
    return finished;
  }
}
