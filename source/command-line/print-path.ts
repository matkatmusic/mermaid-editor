// Prints one path of a diagram as Mermaid source. The path number comes from the one-path view.
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { parseEditorGraph } from '../model/editor-graph-parse.ts';
import { buildSourceWithPropsLines } from '../model/file-format.ts';
// import { buildSourceWithOneClassPerClassDef } from '../model/class-source.ts';
import { buildSourceWithClassLinesForClassMarks } from '../model/class-mark-conversion.ts';
import { buildSourceWithOneClassPerClassDef } from '../model/class-def-lines.ts';
import { buildPathDiagram, parsePathNumber } from '../model/path-diagram.ts';
import { findPrintedRoute } from '../model/path-printed-route.ts';
import { listRouteAndDownstreamEdges } from '../model/route-edges.ts';
import { buildPathSource, buildSubsetSource } from '../model/subset-source.ts';

type PrintPathOptions = ReturnType<typeof parsePrintPathOptions>;
type EditorGraph = ReturnType<typeof parseEditorGraph>['graph'];
type PathDiagram = ReturnType<typeof buildPathDiagram>;

function getUsage() {
    // const USAGE = 'Usage: bun print-path.ts <diagram.mmd> --path 0x01A [--to <blockId>] [--includeAfter]';
    return 'Usage: bun print-path.ts <diagram.mmd> --path 0x01A [--to <blockId> [--fromLevel <1 to 5>]] [--includeAfter]';
}

function parsePrintPathOptions() {
    return parseArgs({
        allowPositionals: true,
        // options: { path: { type: 'string' }, to: { type: 'string' }, includeAfter: { type: 'boolean' } },
        options: { path: { type: 'string' }, to: { type: 'string' }, includeAfter: { type: 'boolean' }, fromLevel: { type: 'string' } },
    });
}

function validateFromLevel(values: PrintPathOptions['values']) {
    if (values.to === undefined)
        throw new Error(getUsage());
    const levelPattern = /^[1-5]$/;
    const isLevelInRange = levelPattern.test(values.fromLevel!);
    if (!isLevelInRange)
        throw new Error(getUsage());
}

function validatePrintPathOptions(options: PrintPathOptions) {
    if (options.positionals.length !== 1)
        throw new Error(getUsage());
    if (options.values.path === undefined)
        throw new Error(getUsage());
    if (options.values.fromLevel !== undefined)
        validateFromLevel(options.values);
}

function readConvertedGraph(file: string) {
    // The conversion turns the lines of an old file format into the lines that the parser reads today.
    // const { graph, problems } = parseEditorGraph(buildSourceWithPropsLines(readFileSync(file, 'utf8')));
    // const { graph, problems } = parseEditorGraph(buildSourceWithPropsLines(buildSourceWithOneClassPerClassDef(readFileSync(file, 'utf8'))));
    const { graph, problems } = parseEditorGraph(buildSourceWithPropsLines(buildSourceWithClassLinesForClassMarks(buildSourceWithOneClassPerClassDef(readFileSync(file, 'utf8')))));
    if (problems.length)
        throw new Error(problems.join('\n'));
    return graph;
}

function validateKnownBlock(graph: EditorGraph, blockId: string) {
    const isKnownBlock = graph.nodes.has(blockId);
    if (!isKnownBlock)
        throw new Error(`Unknown block ${blockId}`);
}

function findLastPlaceWithLevel(graph: EditorGraph, routeIds: string[], lowestLevel: number) {
    for (let place = routeIds.length - 1; place >= 0; place--) {
        const blockLevel = graph.nodes.get(routeIds[place])!.level ?? 0;
        const isLevelHighEnough = blockLevel >= lowestLevel;
        if (isLevelHighEnough)
            return place;
    }
    return -1;
}

function trimRouteToFromLevel(graph: EditorGraph, routeIds: string[], values: PrintPathOptions['values']) {
    const lowestLevel = Number(values.fromLevel);
    const startPlace = findLastPlaceWithLevel(graph, routeIds.slice(0, -1), lowestLevel);
    if (startPlace === -1)
        throw new Error(`No block of level ${lowestLevel} or a larger number is before ${values.to} on path ${values.path}`);
    return routeIds.slice(startPlace);
}

function writePrintedSource(graph: EditorGraph, diagram: PathDiagram, routeIds: string[], includeAfter: boolean | undefined) {
    if (includeAfter) {
        const edges = listRouteAndDownstreamEdges(routeIds, diagram.edges);
        process.stdout.write(buildSubsetSource(graph, [...new Set([...routeIds, ...edges.flat()])], edges));
    }
    else
        process.stdout.write(buildPathSource(graph, routeIds));
}

function main() {
    const options = parsePrintPathOptions();
    validatePrintPathOptions(options);
    const { values, positionals } = options;
    const graph = readConvertedGraph(positionals[0]);
    const diagram = buildPathDiagram(graph);
    const digits = parsePathNumber(values.path!, diagram);
    if (values.to !== undefined)
        validateKnownBlock(graph, values.to);
    // const routeIds = findPrintedRoute(diagram, digits, values.to);
    let routeIds = findPrintedRoute(diagram, digits, values.to);
    if (values.fromLevel !== undefined)
        routeIds = trimRouteToFromLevel(graph, routeIds, values);
    writePrintedSource(graph, diagram, routeIds, values.includeAfter);
}

if (import.meta.main) {
    main();
}
