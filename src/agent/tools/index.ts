import { deleteFile, listFiles, readFile, writeFile } from "./file.ts";
import { webSearch } from "./webSearch.ts";

// All tools combined for the agent
export const tools = {
	readFile,
	writeFile,
	listFiles,
	deleteFile,
	webSearch,
};

export { deleteFile, listFiles, readFile, writeFile } from "./file.ts";
export { webSearch } from "./webSearch.ts";

export const fileTools = {
	readFile,
	writeFile,
	listFiles,
	deleteFile,
};
