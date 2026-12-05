import { execFileSync } from "node:child_process";
import { join } from "node:path";

function isSourceFilePath(relativePath: string): boolean {
    if (relativePath.length === 0) {
        return false;
    }
    const isTestFile = relativePath.endsWith(".test.ts");
    if (isTestFile) {
        return false;
    }
    const isInTestsDirectory = relativePath.startsWith("tests/");
    if (isInTestsDirectory) {
        return false;
    }
    return true;
}

function getTrackedSourceFiles(): string[] {
    const trackedFiles: string[] = [];
    const tracked = execFileSync("git", ["ls-files", "*.ts"], { encoding: "utf8" });
    for (const relativePath of tracked.split("\n")) {
        const isSourceFile = isSourceFilePath(relativePath);
        if (isSourceFile) {
            trackedFiles.push(relativePath);
        }
    }
    return trackedFiles;
}

function buildFilesSection(files: string[]): string {
    const fileListLines: string[] = [];
    for (const file of files) {
        fileListLines.push(`- ${file}`);
    }
    return `# create-mermaid-comments

Write a short plain-language label above each statement that becomes a box in the /create-mermaid diagram.

## Files

${fileListLines.join("\n")}`;
}

function buildCommentFormatSection(): string {
    return `## Comment format

\`// %% <label>\` on its own line, directly above the statement, at the statement's indent. A bare \`%%\` line is not valid TypeScript, so the \`//\` is required.`;
}

function buildStatementsSection(mermaidScriptPath: string): string {
    return `## Which statements get a label

One label per box that /create-mermaid draws (see \`buildStatementsOutcome\` in \`${mermaidScriptPath}\`):

- Every function declaration, \`const name = (...) => ...\` arrow function, and class method: label goes above the declaration.
- Every \`if\`, \`for\`, \`for...of\`, \`for...in\`, \`while\`, \`do...while\`: label goes above the keyword. Phrase it as a question: \`// %% was a cell clicked?\`
- Every other statement directly inside a function body, an \`if\`/\`else\` branch, or a loop body.
- Top-level statements that are not imports or functions.

No label for: import lines, and statements inside a callback passed as an argument (inside \`.map(() => { ... })\`, for example). The whole call is one box, so label the call.`;
}

function buildLabelRulesSection(): string {
    return `## Label text

- 2 to 6 words, lower case, starts with a verb (or is a question, for decisions).
- Say what the step does for the program, not how the code does it.
- No function names, variable names, or code symbols.
- Read top to bottom, the labels tell the story of the function.`;
}

function buildExampleTopHalf(): string {
    return `\`\`\`ts
// %% handle a click on the grid
function onGridClick(event: MouseEvent) {
  // %% find which cell was clicked
  const cell = cellAt(event.clientX, event.clientY);
  // %% did the click miss every cell?
  if (cell === null) {
    // %% ignore the click
    return;
  }`;
}

function buildExampleBottomHalf(): string {
    return `  // %% run the cell's callback
  const result = cell.callback();
  // %% turn the result into html
  const html = renderResult(result);
  // %% show the html on the page
  output.innerHTML = html;
}
\`\`\``;
}

function buildRulesSection(): string {
    return `## Rules

- Change only comment lines. Do not change code.
- A statement that already has a \`// %%\` line: keep it if it is accurate, fix it if it is not. Never add a second one.
- Keep existing \`//\` comments. Put the \`// %%\` line between them and the statement.`;
}

function buildCheckSection(files: string[]): string {
    return `## Check

Run \`git diff -U0 -- ${files.join(" ")}\`. Every added line must be a \`// %%\` line. Every removed line must be an old \`// %%\` line. Undo anything else.`;
}

function main() {
    const argumentFiles = process.argv.slice(2);
    const files = argumentFiles.length > 0 ? argumentFiles : getTrackedSourceFiles();
    const mermaidScriptPath = join(import.meta.dirname, "..", "create-mermaid", "mermaid.ts");
    const sections: string[] = [];
    sections.push(buildFilesSection(files));
    sections.push(buildCommentFormatSection());
    sections.push(buildStatementsSection(mermaidScriptPath));
    sections.push(buildLabelRulesSection());
    sections.push(`${buildExampleTopHalf()}\n${buildExampleBottomHalf()}`);
    sections.push(buildRulesSection());
    sections.push(buildCheckSection(files));
    console.log(sections.join("\n\n"));
}

if (import.meta.main) {
    main();
}
