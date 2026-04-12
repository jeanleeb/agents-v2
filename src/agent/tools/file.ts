import fs from "node:fs/promises";
import path from "node:path";
import { tool } from "ai";
import { z } from "zod";

export const readFile = tool({
	description:
		"Read the full contents of a file at the given path, always use this to read a file",
	inputSchema: z.object({
		path: z.string().describe("The path to the file to read"),
	}),
	execute: async ({ path: filePath }: { path: string }) => {
		try {
			const content = await fs.readFile(filePath, "utf-8");
			return content;
		} catch (error) {
			return `There was an error reading the file, here is the native error from node.js: ${error}`;
		}
	},
});

export const writeFile = tool({
	description:
		"Write content to a file at a specified given path. Creates the file if it doesn't exist and overwrites it if it does.",
	inputSchema: z.object({
		path: z.string().describe("The path to the file to write to"),
		content: z.string().describe("The content to write to the file"),
	}),
	execute: async ({
		path: filePath,
		content,
	}: {
		path: string;
		content: string;
	}) => {
		try {
			const directory = path.dirname(filePath);
			await fs.mkdir(directory, { recursive: true });

			await fs.writeFile(filePath, content, "utf-8");
			return `Successfully wrote ${content.length} characters to ${filePath}.`;
		} catch (error) {
			return `Unable to write to the file at that path, here is the node.js error: ${error}`;
		}
	},
});

export const listFiles = tool({
	description:
		"List all the files and directories in the specified directory path.",
	inputSchema: z.object({
		directory: z
			.string()
			.describe("The directory path to list the contents of.")
			.default("."),
	}),
	execute: async ({ directory }: { directory: string }) => {
		try {
			const entries = await fs.readdir(directory, { withFileTypes: true });
			const items = entries.map((entry) => {
				const type = entry.isDirectory() ? "[dir]" : "[file]";
				return `${type} ${entry.name}`;
			});

			return items.length > 0
				? items.join("\n")
				: `Directory ${directory} is empty`;
		} catch (error) {
			return `Could not list the contents in this directory, here is the node.js error: ${error}`;
		}
	},
});

export const deleteFile = tool({
	description:
		"Delete a file at a given path. Use this with caution as it is irreversible.",
	inputSchema: z.object({
		path: z.string().describe("The path to the file to delete"),
	}),
	execute: async ({ path: filePath }: { path: string }) => {
		try {
			await fs.unlink(filePath);
			return `Successfully deleted the file at ${filePath}`;
		} catch (error) {
			return `Could not delete the file at ${filePath}, here is the node.js error: ${error}`;
		}
	},
});
