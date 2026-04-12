import { evaluate } from "@lmnr-ai/lmnr";
import dataset from "./data/agent-multiturn.json" with { type: "json" };
import { llmJudge, toolOrderCorrect, toolsAvoided } from "./evaluators";
import { multiTurnExecutorWithMocks } from "./executors";
import type { MultiTurnEvalData, MultiTurnTarget } from "./types";

const executor = async (data: MultiTurnEvalData) => {
	return multiTurnExecutorWithMocks(data);
};

evaluate({
	data: dataset as unknown as Array<{
		data: MultiTurnEvalData;
		target: MultiTurnTarget;
	}>,
	executor,
	evaluators: {
		toolOrder: (output, target) => {
			if (!target) return 1;
			return toolOrderCorrect(output, target);
		},
		toolsAvoided: (output, target) => {
			if (!target) return 1;
			return toolsAvoided(output, target);
		},
		outputQuality: async (output, target) => {
			if (!target) return 1;
			return llmJudge(output, target);
		},
	},
	config: {
		projectApiKey: process.env.LMNR_PROJECT_API_KEY,
	},
	groupName: "agent-multiturn",
});
