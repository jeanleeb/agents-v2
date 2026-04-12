import { openai } from "@ai-sdk/openai";
import { generateText, type ModelMessage, stepCountIs, type ToolSet } from "ai";
import { z } from "zod";
import { SYSTEM_PROMPT } from "../dist/agent/system/prompt";
import type { EvalData, MultiTurnEvalData, MultiTurnResult } from "./types";
import { buildMessages, buildMockedTools } from "./utils";

type ToolDefinition = {
	description: string;
	parameters: z.ZodObject<z.ZodRawShape>;
};

const TOOL_DEFINITIONS: Record<string, ToolDefinition> = {
	readFile: {
		description: "Read the contents of a file at the specified path",
		parameters: z.object({
			path: z.string().describe("the path to a file that you want to read"),
		}),
	},
	writeFile: {
		description: "Write given content to the file at the specified path",
		parameters: z.object({
			path: z
				.string()
				.describe("the path to the file that you want to write to"),
			content: z.string().describe("the content to write to the file"),
		}),
	},
	listFiles: {
		description: "List all the files in a given directory",
		parameters: z.object({
			path: z.string().describe("the path to the directory to list files from"),
		}),
	},
	deleteFile: {
		description: "Delete a file at the specified path",
		parameters: z.object({
			path: z.string().describe("the path to the file that you want to delete"),
		}),
	},
	runCommand: {
		description: "Execute a shell command and return its output",
		parameters: z.object({
			command: z.string().describe("the shell command to execute"),
		}),
	},
};

export const singleTurnExecutorWithMocks = async (data: EvalData) => {
	const messages = buildMessages(data);

	const tools: ToolSet = {};
	for (const toolName of data.tools) {
		const def = TOOL_DEFINITIONS[toolName];

		if (def) {
			tools[toolName] = {
				description: def.description,
				inputSchema: def.parameters,
			};
		}
	}

	const { toolCalls } = await generateText({
		model: openai(data.config?.model || "gpt-5-mini"),
		messages,
		tools,
		stopWhen: stepCountIs(1),
		temperature: data.config?.temperature ?? undefined,
	});

	const calls = toolCalls.map((call) => ({
		toolName: call.toolName,
		args: "args" in call ? call.args : undefined,
	}));

	const toolNames = toolCalls.map((call) => call.toolName);

	return {
		toolCalls: calls,
		toolNames,
		selectedAny: toolNames.length > 0,
	};
};

export const multiTurnExecutorWithMocks = async (
	data: MultiTurnEvalData,
): Promise<MultiTurnResult> => {
	const tools = buildMockedTools(data.mockTools);

	const messages: ModelMessage[] = data.messages ?? [
		{ role: "system", content: SYSTEM_PROMPT },
		{ role: "user", content: data.prompt as string },
	];

	const result = await generateText({
		model: openai(data.config?.model || "gpt-5-mini"),
		messages,
		tools,
		stopWhen: stepCountIs(data.config?.maxSteps ?? 20),
	});

	const allToolCalls: string[] = [];
	const steps = result.steps.map((step) => {
		const stepToolCalls = (step.toolCalls ?? []).map((call) => {
			allToolCalls.push(call.toolName);
			return {
				toolName: call.toolName,
				args: "args" in call ? call.args : {},
			};
		});

		const stepToolResults = (step.staticToolResults ?? []).map(
			(toolResult) => ({
				toolName: toolResult.toolName,
				result: "results" in toolResult ? toolResult.results : {},
			}),
		);

		return {
			toolCalls: stepToolCalls.length > 0 ? stepToolCalls : undefined,
			toolResults: stepToolResults.length > 0 ? stepToolResults : undefined,
			text: step.text || undefined,
		};
	});

	const toolsUsed = [...new Set(allToolCalls)];

	return {
		text: result.text,
		steps,
		toolsUsed,
		toolCallOrder: allToolCalls,
	};
};
