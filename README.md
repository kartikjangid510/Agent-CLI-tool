# AI Agent CLI Tool

A conversational terminal-based AI coding agent powered by Node.js and the Gemini 2.0 Flash API. This tool acts similarly to Cursor or Windsurf, accepting natural language instructions to generate files and execute commands. 

This specific implementation is tuned to clone the Scaler Academy landing page step-by-step using a robust `START → THINK → TOOL → OBSERVE → OUTPUT` loop.

## Features

- **Terminal-based Chat Interface**: Communicate with the AI directly from your CLI.
- **Agent Loop**: Continuous reasoning and execution loop enforcing step-by-step operations.
- **JSON Outputs**: The agent thinks and acts strictly using structured JSON outputs.
- **Dynamic File Generation**: Generates HTML, CSS, and JS files on disk automatically.
- **Command Execution**: The AI can execute safe terminal commands.

## Setup Instructions

### Prerequisites
- Node.js installed (v18+ recommended)
- A Google Gemini API Key

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Environment Variables:**
   Rename `.env.example` to `.env` and add your Gemini API key:
   ```bash
   cp .env.example .env
   # Edit .env and replace with your key: GEMINI_API_KEY=your_api_key
   ```

3. **Run the CLI Agent:**
   ```bash
   npm start
   ```

## Usage

Once the CLI is running, type your instructions. 

### Sample Interaction

**You:**
> Clone the Scaler Academy landing page

**Agent Execution Output:**
```
[START] Initiating task to clone the Scaler Academy landing page.
[THINK] I need to break this down. First, I will create the main directory structure and the HTML file.
  > Running Tool: writeFile
  > Result: File written successfully to generated/scaler_clone/index.html

[THINK] The HTML is set up. Now I need to create the CSS file to match Scaler's branding.
  > Running Tool: writeFile
  > Result: File written successfully to generated/scaler_clone/style.css

[THINK] The styling is applied. Let's add some basic interactivity with JavaScript.
  > Running Tool: writeFile
  > Result: File written successfully to generated/scaler_clone/script.js

[OUTPUT] The Scaler Academy landing page clone has been successfully generated in the 'generated/scaler_clone' directory. You can open 'index.html' in your browser to view it!
```

## Opening the Output

After the agent completes the generation step, locate the `generated/scaler_clone/` folder and double-click `index.html` or open it in your browser to view the modern, responsive UI.
