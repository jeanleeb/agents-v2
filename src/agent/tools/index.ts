import { deleteFile, listFiles, readFile, writeFile } from "./file.ts";

// All tools combined for the agent
export const tools = {
	readFile,
	writeFile,
	listFiles,
	deleteFile,
};

export { deleteFile, listFiles, readFile, writeFile } from "./file.ts";

export const fileTools = {
	readFile,
	writeFile,
	listFiles,
	deleteFile,
};
