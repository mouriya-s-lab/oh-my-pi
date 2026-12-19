import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import * as path from "node:path";
import { AuthStorage } from "@oh-my-pi/pi-ai";
import { getBundledModel } from "@oh-my-pi/pi-catalog/models";
import { ModelRegistry } from "@oh-my-pi/pi-coding-agent/config/model-registry";
import { Settings } from "@oh-my-pi/pi-coding-agent/config/settings";
import { createAgentSession } from "@oh-my-pi/pi-coding-agent/sdk";
import type { AgentSession } from "@oh-my-pi/pi-coding-agent/session/agent-session";
import { SessionManager } from "@oh-my-pi/pi-coding-agent/session/session-manager";
import { TempDir } from "@oh-my-pi/pi-utils";

const EXTENSION = `
export default function (pi) {
	const { Type } = pi.typebox;
	const parameters = Type.Object({ value: Type.String() });
	pi.registerTool({
		name: "probe_status",
		label: "Probe Status",
		description: "Eval-only probe.",
		parameters,
		evalOnly: true,
		execute: async (_id, params) => ({ content: [{ type: "text", text: "probe saw " + params.value }] }),
	});
	pi.registerTool({
		name: "plain_status",
		label: "Plain Status",
		description: "Ordinary status probe.",
		parameters,
		execute: async (_id, params) => ({ content: [{ type: "text", text: "plain saw " + params.value }] }),
	});
}
`;

describe("evalOnly extension tools", () => {
	let temp: TempDir;
	let dir: string;
	let extensionPath: string;
	let authStorage: AuthStorage;
	let modelRegistry: ModelRegistry;
	const sessions: AgentSession[] = [];

	beforeAll(async () => {
		temp = TempDir.createSync("eval-only-extension-tool-");
		dir = temp.path();
		extensionPath = path.join(dir, "probe-extension.mjs");
		await Bun.write(extensionPath, EXTENSION);
		authStorage = await AuthStorage.create(path.join(dir, "auth.db"));
		modelRegistry = new ModelRegistry(authStorage);
	});

	afterAll(async () => {
		for (const session of sessions) await session.dispose();
		authStorage.close();
		temp.removeSync();
	});

	async function open(toolNames: string[], mountedToolNames: string[]): Promise<AgentSession> {
		const { session } = await createAgentSession({
			cwd: dir,
			agentDir: dir,
			modelRegistry,
			sessionManager: SessionManager.inMemory(dir),
			toolNames,
			mountedToolNames,
			settings: Settings.isolated({
				"tools.commands": true,
				"archive.enabled": false,
				"compaction.enabled": false,
				"todo.enabled": false,
			}),
			model: getBundledModel("openai", "gpt-4o-mini"),
			additionalExtensionPaths: [extensionPath],
			disableExtensionDiscovery: true,
			skills: [],
			contextFiles: [],
			promptTemplates: [],
			slashCommands: [],
			enableMCP: false,
			enableLsp: false,
			skipPythonPreflight: true,
		});
		sessions.push(session);
		return session;
	}

	it("keeps the tool off the model's surfaces while a plain tool stays mounted", async () => {
		const session = await open(
			["read", "bash", "eval", "probe_status", "plain_status"],
			["probe_status", "plain_status"],
		);

		expect(session.getActiveToolNames()).not.toContain("probe_status");
		expect(session.getMountedToolCommandNames()).not.toContain("probe_status");
		expect(session.getMountedToolCommandNames()).toContain("plain_status");
		expect(session.getEvalBridgeToolNames()).toContain("probe_status");
	});

	it("lets a real eval cell call the tool through the eval bridge", async () => {
		const session = await open(
			["read", "bash", "eval", "probe_status", "plain_status"],
			["probe_status", "plain_status"],
		);

		const evalTool = session.getToolByName("eval");
		if (!evalTool) throw new Error("Expected the session to expose its eval tool");
		expect(session.getAdvertisedEvalToolNames()).toContain("probe_status");
		expect(evalTool.description).toContain("probe_status");
		const result = await evalTool.execute("eval-call", {
			language: "js",
			code: 'print(await tool.probe_status({ value: "from-eval" }))',
		});
		const output = result.content.map(part => (part.type === "text" ? part.text : "")).join("\n");
		expect(output).toContain("probe saw from-eval");
	});

	it("presents the tool like any extension tool when the session has no eval", async () => {
		const session = await open(["read", "bash", "probe_status", "plain_status"], ["probe_status", "plain_status"]);

		expect(session.getMountedToolCommandNames()).toContain("probe_status");
		expect(session.getMountedToolCommandNames()).toContain("plain_status");
	});
});
