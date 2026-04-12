import { evaluate } from "@lmnr-ai/lmnr";
import dataset from "./data/file-tools.json" with { type: "json" };
import { toolSelectionScore } from "./evaluators";
import { singleTurnExecutorWithMocks } from "./executors";
import type { EvalData, EvalTarget } from "./types";

const executor = async (data: EvalData) => {
	return singleTurnExecutorWithMocks(data);
};

evaluate({
	data: dataset as any,
	executor,
	evaluators: {
		selectionScore: (output, target: any) => {
			if (target?.category === "secondary") return 1;

			return toolSelectionScore(output, target as EvalTarget);
		},
	},
	config: {
		projectApiKey: process.env.LMNR_PROJECT_API_KEY,
	},
	groupName: "file-tools-selection",
});
