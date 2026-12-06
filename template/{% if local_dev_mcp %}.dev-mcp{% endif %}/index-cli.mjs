import { cleanIndex, fileOutline, generateIndex, getIndex, indexStatus } from "./index.mjs";

const [command = "generate", arg] = process.argv.slice(2);
const commands = {
  generate: generateIndex,
  status: indexStatus,
  check: indexStatus,
  clean: cleanIndex,
  file: () => fileOutline({ path: arg }),
  section: () => getIndex({ section: arg }),
};
if (!Object.hasOwn(commands, command)) throw new Error("Expected generate, status, check, clean, file or section.");
const result = commands[command]();
console.log(JSON.stringify(result, null, 2));
if (command === "check" && result.state !== "current") process.exitCode = 1;

