import "dotenv/config";
import { openai } from "@ai-sdk/openai";
import { getTracer, Laminar } from "@lmnr-ai/lmnr";
import { type ModelMessage, streamText } from "ai";
import type { AgentCallbacks, ToolCallInfo } from "../types.ts";
import { filterCompatibleMessages } from "./system/filterMessages.ts";
import { SYSTEM_PROMPT } from "./system/prompt.ts";
import { tools } from "./tools/index.ts";

const MODEL_NAME = "gpt-5-mini";

Laminar.initialize({
	projectApiKey: process.env.LMNR_PROJECT_API_KEY,
});

export const runAgent = async (
	userMessage: string,
	conversationHistory: ModelMessage[],
	callbacks: AgentCallbacks,
): Promise<ModelMessage[]> => {
	const workingHistory = filterCompatibleMessages(conversationHistory);

	const messages: ModelMessage[] = [
		{
			role: "system",
			content: SYSTEM_PROMPT,
		},
		...workingHistory,
		{
			role: "user",
			content: userMessage,
		},
	];

	let fullResponse = "";

	while (true) {
		const result = streamText({
			model: openai(MODEL_NAME),
			messages,
			tools,
			experimental_telemetry: {
				isEnabled: true,
				tracer: getTracer(),
			},
		});

		const toolCalls: ToolCallInfo[] = [];
		let currentText = "";
		let streamError: Error | null = null;

		try {
			for await (const chunk of result.fullStream) {
				if (chunk.type === "text-delta") {
					currentText += chunk.text;
					callbacks.onToken(chunk.text);
				}

				if (chunk.type === "tool-call") {
					const input = "input" in chunk ? chunk.input : {};
					toolCalls.push({
						toolCallId: chunk.toolCallId,
						toolName: chunk.toolName,
						args: input as Record<string, unknown>,
					});
					callbacks.onToolCallStart(chunk.toolName, input);
				}

				if (chunk.type === "tool-result") {
					const toolResult = "result" in chunk ? chunk.result : chunk.output;
					callbacks.onToolCallEnd(
						chunk.toolName,
						typeof toolResult === "string"
							? toolResult
							: JSON.stringify(toolResult),
					);
				}
			}
		} catch (error) {
			streamError = error as Error;

			if (
				!currentText &&
				!streamError.message.includes("No output generated")
			) {
				throw streamError;
			}
		}

		fullResponse += currentText;

		if (streamError && !currentText) {
			fullResponse = "Sorry about that.";
			callbacks.onToken(fullResponse);
			break;
		}

		const finishReason = await result.finishReason;
		const responseMessages = await result.response;
		messages.push(...responseMessages.messages);

		if (finishReason !== "tool-calls" || toolCalls.length === 0) {
			break;
		}
	}

	callbacks.onComplete(fullResponse);

	return messages;
};
