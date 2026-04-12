import "dotenv/config";
import { openai } from "@ai-sdk/openai";
import { getTracer, Laminar } from "@lmnr-ai/lmnr";
import { generateText, type ModelMessage } from "ai";
import type { AgentCallbacks } from "../types.ts";
import { SYSTEM_PROMPT } from "./system/prompt.ts";
import { tools } from "./tools/index.ts";

const MODEL_NAME = "gpt-5-mini";

Laminar.initialize({
	projectApiKey: process.env.LAMINAR_API_KEY,
});

export const runAgent = async (
	userMessage: string,
	conversationHistory: ModelMessage[],
	callbacks: AgentCallbacks,
): Promise<any> => {
	const response = await generateText({
		model: openai(MODEL_NAME),
		prompt: userMessage,
		system: SYSTEM_PROMPT,
		tools: tools,
		experimental_telemetry: {
			isEnabled: true,
			tracer: getTracer(),
		},
	});

	await Laminar.flush();

	console.log("done");
};
