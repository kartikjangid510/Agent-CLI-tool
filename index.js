import { GoogleGenAI } from '@google/genai';
import * as dotenv from 'dotenv';
import * as readline from 'readline';
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

// Load environment variables
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
    console.error("Error: GEMINI_API_KEY environment variable not set. Please create a .env file.");
    process.exit(1);
}

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// System instruction enforces behavior, formatting, and roles
const systemPrompt = `You are an autonomous AI coding agent operating inside a local terminal environment.
Your goal is to complete tasks step-by-step using tools.

CRITICAL RULE: You MUST ALWAYS respond with a single, valid JSON object. No markdown formatting blocks around the JSON, no conversational text before or after the JSON.

Your JSON must match this structure exactly:
{
  "step": "START | THINK | TOOL | OBSERVE | OUTPUT",
  "content": "A detailed explanation of your reasoning, intent, or final message to the user.",
  "tool_name": "executeCommand | writeFile | (leave empty if step is not TOOL)",
  "tool_args": { "cmd": "..." } OR { "path": "...", "content": "..." } (leave empty if step is not TOOL)
}

You have access to the following tools:
1. executeCommand
   - Description: Executes a shell command in the local environment.
   - Arguments: { "cmd": "the bash command string" }
2. writeFile
   - Description: Creates or updates a file dynamically. Missing directories are created automatically.
   - Arguments: { "path": "path/to/file.ext", "content": "file content as string" }

Agent Loop Sequence:
- START: Use this for your initial reaction and to define the high-level plan.
- THINK: Reason about the immediate next step. Break tasks down. Do NOT complete everything at once.
- TOOL: Execute a specific tool. Wait for the system to provide an OBSERVE step.
- OBSERVE: You do not generate this step. The system provides it with the result of your tool call. Wait for this before proceeding.
- OUTPUT: Use this step ONLY when the entire task is successfully completed.

Task Instructions (Clone Scaler Academy):
- If the user asks to clone Scaler Academy, you MUST generate separate files: 'generated/scaler_clone/index.html', 'generated/scaler_clone/style.css', and 'generated/scaler_clone/script.js'.
- You must create a modern, responsive landing page visually resembling Scaler Academy.
- Use their color palette (dark blue, orange, white).
- Include a Navbar, Hero section with clear CTA buttons, informative cards/stats, and a modern Footer.
- You must perform this task sequentially. E.g., THINK -> TOOL (create HTML) -> THINK -> TOOL (create CSS) -> THINK -> TOOL (create JS) -> OUTPUT.`;

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

let chat = null;

function parseJsonSafe(str) {
    try {
        // Remove markdown formatting if the model accidentally included it
        const cleanStr = str.replace(/```json\n/g, '').replace(/```\n?/g, '').trim();
        return JSON.parse(cleanStr);
    } catch (e) {
        return null;
    }
}

async function runAgentLoop(userPrompt) {
    console.log(`\n\x1b[36m[System]\x1b[0m Agent started task: "${userPrompt}"\n`);
    
    // Start chat session if not already started
    if (!chat) {
        chat = ai.chats.create({
            model: "gemini-3-flash-preview",
            config: {
                systemInstruction: systemPrompt
            }
        });
    }

    let currentMessage = JSON.stringify({
        user_request: userPrompt
    });

    while (true) {
        try {
            const result = await chat.sendMessage({ message: currentMessage });
            const responseText = result.text;
            
            const action = parseJsonSafe(responseText);
            
            if (!action) {
                console.error("\x1b[31m[Error]\x1b[0m Agent returned invalid JSON. Raw response:");
                console.log(responseText);
                currentMessage = JSON.stringify({
                    error: "Invalid JSON. You must return only valid JSON."
                });
                continue;
            }

            // Print the agent's action
            let color = "\x1b[37m"; // White
            if (action.step === "START") color = "\x1b[35m"; // Magenta
            if (action.step === "THINK") color = "\x1b[33m"; // Yellow
            if (action.step === "TOOL") color = "\x1b[34m"; // Blue
            if (action.step === "OUTPUT") color = "\x1b[32m"; // Green

            console.log(`${color}[${action.step}]\x1b[0m ${action.content}`);

            // Handle the state transitions
            if (action.step === "OUTPUT") {
                console.log(`\n\x1b[32m[System]\x1b[0m Agent finished task.\n`);
                break;
            }

            if (action.step === "TOOL") {
                const { tool_name, tool_args } = action;
                console.log(`  \x1b[90m> Running Tool: ${tool_name}\x1b[0m`);
                
                let toolResult = "";
                try {
                    if (tool_name === "executeCommand") {
                        const output = execSync(tool_args.cmd, { encoding: 'utf-8', stdio: 'pipe' });
                        toolResult = output.trim() || "Command executed successfully with no output.";
                    } else if (tool_name === "writeFile") {
                        const dir = path.dirname(tool_args.path);
                        if (!fs.existsSync(dir)) {
                            fs.mkdirSync(dir, { recursive: true });
                        }
                        fs.writeFileSync(tool_args.path, tool_args.content, 'utf-8');
                        toolResult = `File written successfully to ${tool_args.path}`;
                    } else {
                        toolResult = `Error: Unknown tool ${tool_name}`;
                    }
                } catch (error) {
                    toolResult = `Command/Tool failed: ${error.message}`;
                    if (error.stderr) toolResult += `\nStderr: ${error.stderr.toString()}`;
                }

                console.log(`  \x1b[90m> Result: ${toolResult.substring(0, 150)}${toolResult.length > 150 ? '...' : ''}\x1b[0m\n`);

                // Feedback the result to the agent
                currentMessage = JSON.stringify({
                    step: "OBSERVE",
                    result: toolResult
                });
            } else if (action.step === "START" || action.step === "THINK") {
                // If it's just thinking, prompt it to continue with a TOOL or OUTPUT
                currentMessage = JSON.stringify({
                    system_message: "Please proceed with the next step (TOOL or OUTPUT)."
                });
            } else {
                currentMessage = JSON.stringify({
                    system_message: "Unknown step. Please use START, THINK, TOOL, or OUTPUT."
                });
            }

        } catch (error) {
            console.error("\x1b[31m[Error]\x1b[0m Communicating with Gemini API:", error);
            break;
        }
    }
}

function promptUser() {
    try {
        rl.question('\x1b[32mYou: \x1b[0m', async (input) => {
            if (input.toLowerCase() === 'exit' || input.toLowerCase() === 'quit') {
                console.log('Exiting...');
                rl.close();
                process.exit(0);
                return;
            }
            
            await runAgentLoop(input);
            promptUser();
        });
    } catch (e) {
        process.exit(0);
    }
}

console.log("\x1b[36m==========================================\x1b[0m");
console.log("\x1b[1m🤖 AI Coding Agent CLI Initialization...\x1b[0m");
console.log("\x1b[36m==========================================\x1b[0m");
console.log("Type 'exit' to quit.\n");
promptUser();
