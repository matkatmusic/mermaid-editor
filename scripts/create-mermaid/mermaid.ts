import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import ts from "typescript";
import { buildClassLines } from "./diagramClasses.ts";
import { addChainToParts, addSameFileCallEdges, type DiagramParts } from "./diagramParts.ts";
import { getFunctionLikeChains } from "./functionChains.ts";
import { getRelativeImportMap } from "./importMap.ts";
import { collectBaseIds } from "./statementLabels.ts";
import type { Chain, WalkContext } from "./walkTypes.ts";

function sortStatementsIntoChains(sourceFile: ts.SourceFile, importMap: Map<string, string>, chains: Chain[], fileChainStatements: ts.Statement[]): void {
    for (const statement of sourceFile.statements) {
        const isImport = ts.isImportDeclaration(statement);
        if (isImport) {
            continue;
        }
        const functionChains = getFunctionLikeChains(statement, importMap);
        if (functionChains !== null) {
            chains.push(...functionChains);
            continue;
        }
        fileChainStatements.push(statement);
    }
}

function collectChains(sourceFile: ts.SourceFile, importMap: Map<string, string>): Chain[] {
    const chains: Chain[] = [];
    const fileChainStatements: ts.Statement[] = [];
    sortStatementsIntoChains(sourceFile, importMap, chains, fileChainStatements);
    if (fileChainStatements.length > 0) {
        chains.push({ topBox: null, statements: fileChainStatements });
    }
    return chains;
}

function countBaseIds(chains: Chain[]): Map<string, number> {
    const totalCounts = new Map<string, number>();
    for (const chain of chains) {
        collectBaseIds(chain.statements, totalCounts);
    }
    return totalCounts;
}

function buildDiagramText(relativePath: string, fileBoxId: string, parts: DiagramParts): string {
    const classLines = buildClassLines(parts.boxLines, parts.funcDeclIds, fileBoxId);
    const lines = [`${fileBoxId}["${relativePath}"]`, ...parts.boxLines, ...parts.edgeLines, ...classLines];
    return `%%{init: {"flowchart": {"wrappingWidth": 100000}}}%%\nflowchart TD\n${lines.join("\n")}\n`;
}

export function generateMermaidForFile(relativePath: string, sourceText: string): string {
    const fileBoxId = "B_" + relativePath.replace(/[^A-Za-z0-9_]/g, "_");
    const sourceFile = ts.createSourceFile(relativePath, sourceText, ts.ScriptTarget.Latest, true);
    const importMap = getRelativeImportMap(sourceFile);
    const chains = collectChains(sourceFile, importMap);
    const ctx: WalkContext = { importMap, totalCounts: countBaseIds(chains), runningCounts: new Map() };
    const parts: DiagramParts = { boxLines: [], edgeLines: [], functionExits: new Map(), funcDeclIds: new Set(), allCallSites: [] };
    for (const chain of chains) {
        addChainToParts(chain, fileBoxId, ctx, parts);
    }
    addSameFileCallEdges(parts);
    parts.boxLines.sort();
    return buildDiagramText(relativePath, fileBoxId, parts);
}

function isSkippedDiagramPath(line: string): boolean {
    const isBlank = line.length === 0;
    const isTestFile = line.endsWith(".test.ts");
    const isInTestsFolder = line.startsWith("tests/");
    const isTestPath = isTestFile || isInTestsFolder;
    return isBlank || isTestPath;
}

function listDiagramSourceFiles(repoRoot: string): string[] {
    const tracked = execFileSync("git", ["-C", repoRoot, "ls-files", "*.ts"], { encoding: "utf8" });
    const diagramSourceFiles: string[] = [];
    for (const line of tracked.split("\n")) {
        const isSkipped = isSkippedDiagramPath(line);
        if (isSkipped) {
            continue;
        }
        diagramSourceFiles.push(line);
    }
    return diagramSourceFiles;
}

function writeDiagramFile(repoRoot: string, relativePath: string): void {
    const sourceText = readFileSync(join(repoRoot, relativePath), "utf8");
    const diagramPath = join(repoRoot, ".taskTools", "diagrams", relativePath.replace(/\.ts$/, ".mmd"));
    mkdirSync(dirname(diagramPath), { recursive: true });
    writeFileSync(diagramPath, generateMermaidForFile(relativePath, sourceText));
}

export function writeAllDiagrams(repoRoot: string = process.cwd()): void {
    for (const relativePath of listDiagramSourceFiles(repoRoot)) {
        writeDiagramFile(repoRoot, relativePath);
    }
}

function main(): void {
    writeAllDiagrams();
}

if (import.meta.main) {
    main();
}
