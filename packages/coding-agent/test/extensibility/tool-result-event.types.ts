import type {
	AskToolResultEvent,
	AstEditToolResultEvent,
	AstGrepToolResultEvent,
	DebugToolResultEvent,
	EvalToolResultEvent,
	FindToolResultEvent,
	GithubToolResultEvent,
	GitlabToolResultEvent,
	GoalToolResultEvent,
	LspToolResultEvent,
	RetainToolResultEvent,
	TaskToolResultEvent,
	TodoToolResultEvent,
	ToolResultEvent,
	WaitToolResultEvent,
} from "@oh-my-pi/pi-coding-agent/extensibility/extensions/types";
import type { TaskToolDetails } from "@oh-my-pi/pi-coding-agent/task/task-details";
import type { AskToolDetails } from "@oh-my-pi/pi-coding-agent/tools/details/ask";
import type { AstEditToolDetails } from "@oh-my-pi/pi-coding-agent/tools/details/ast-edit";
import type { AstGrepToolDetails } from "@oh-my-pi/pi-coding-agent/tools/details/ast-grep";
import type { DebugToolDetails } from "@oh-my-pi/pi-coding-agent/tools/details/debug";
import type { EvalToolDetails } from "@oh-my-pi/pi-coding-agent/tools/details/eval";
import type { FindToolDetails } from "@oh-my-pi/pi-coding-agent/tools/details/find";
import type { GhToolDetails } from "@oh-my-pi/pi-coding-agent/tools/details/github";
import type { GlToolDetails } from "@oh-my-pi/pi-coding-agent/tools/details/gitlab";
import type { GoalToolDetails } from "@oh-my-pi/pi-coding-agent/tools/details/goal";
import type { LspToolDetails } from "@oh-my-pi/pi-coding-agent/tools/details/lsp";
import type { MemoryRetainDetails } from "@oh-my-pi/pi-coding-agent/tools/details/memory";
import type { TodoToolDetails } from "@oh-my-pi/pi-coding-agent/tools/details/todo";
import type { CoordinationDetails } from "@oh-my-pi/pi-coding-agent/tools/details/wait";

type Assert<T extends true> = T;
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : { left: A; right: B }) : { left: A; right: B };
type AllTrue<T> = [T[keyof T]] extends [true] ? true : { [K in keyof T as T[K] extends true ? never : K]: T[K] };

interface DetailsByTool {
	ask: AskToolDetails;
	ast_edit: AstEditToolDetails;
	ast_grep: AstGrepToolDetails;
	debug: DebugToolDetails;
	eval: EvalToolDetails;
	find: FindToolDetails;
	github: GhToolDetails;
	gitlab: GlToolDetails;
	goal: GoalToolDetails;
	lsp: LspToolDetails;
	retain: MemoryRetainDetails;
	task: TaskToolDetails;
	todo: TodoToolDetails;
	wait: CoordinationDetails;
}

type EventFor<TName extends string> = Extract<ToolResultEvent, { toolName: TName }>;

export type BuiltinToolDetails = Assert<
	AllTrue<{ [K in keyof DetailsByTool]: Same<EventFor<K>["details"], DetailsByTool[K] | undefined> }>
>;

export type NamedEventExports = Assert<
	AllTrue<{
		ask: Same<AskToolResultEvent, EventFor<"ask">>;
		ast_edit: Same<AstEditToolResultEvent, EventFor<"ast_edit">>;
		ast_grep: Same<AstGrepToolResultEvent, EventFor<"ast_grep">>;
		debug: Same<DebugToolResultEvent, EventFor<"debug">>;
		eval: Same<EvalToolResultEvent, EventFor<"eval">>;
		find: Same<FindToolResultEvent, EventFor<"find">>;
		github: Same<GithubToolResultEvent, EventFor<"github">>;
		gitlab: Same<GitlabToolResultEvent, EventFor<"gitlab">>;
		goal: Same<GoalToolResultEvent, EventFor<"goal">>;
		lsp: Same<LspToolResultEvent, EventFor<"lsp">>;
		retain: Same<RetainToolResultEvent, EventFor<"retain">>;
		task: Same<TaskToolResultEvent, EventFor<"task">>;
		todo: Same<TodoToolResultEvent, EventFor<"todo">>;
		wait: Same<WaitToolResultEvent, EventFor<"wait">>;
	}>
>;
