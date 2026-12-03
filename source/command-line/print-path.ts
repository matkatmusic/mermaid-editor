// Prints one path of a diagram as Mermaid source. A path number is the number that the one-path view shows.
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { parseEditorGraph } from '../model/editor-graph-parse.ts';
import { buildSourceWithPropsLines } from '../model/file-format.ts';
// import { buildSourceWithOneClassPerClassDef } from '../model/class-source.ts';
import { buildSourceWithClassLinesForClassMarks, buildSourceWithOneClassPerClassDef } from '../model/class-source.ts';
import { buildPathDiagram, findPrintedRoute, listRouteAndDownstreamEdges, parsePathNumber } from '../model/filtered-route-view-model.ts';
import { buildPathSource, buildSubsetSource } from '../model/subset-source.ts';

// const USAGE = 'Usage: bun print-path.ts <diagram.mmd> --path 0x01A [--to <blockId>] [--includeAfter]';
const USAGE = 'Usage: bun print-path.ts <diagram.mmd> --path 0x01A [--to <blockId> [--fromLevel <1 to 5>]] [--includeAfter]';

const { values, positionals } = parseArgs({
    allowPositionals: true,
    // options: { path: { type: 'string' }, to: { type: 'string' }, includeAfter: { type: 'boolean' } },
    options: { path: { type: 'string' }, to: { type: 'string' }, includeAfter: { type: 'boolean' }, fromLevel: { type: 'string' } },
});
if (positionals.length !== 1)
    throw new Error(USAGE);
if (values.path === undefined)
    throw new Error(USAGE);
if (values.fromLevel !== undefined) {
    if (values.to === undefined)
        throw new Error(USAGE);
    if (!/^[1-5]$/.test(values.fromLevel))
        throw new Error(USAGE);
}
// The conversion turns the lines of an old file format into the lines that the parser reads today.
// const { graph, problems } = parseEditorGraph(buildSourceWithPropsLines(readFileSync(positionals[0], 'utf8')));
// const { graph, problems } = parseEditorGraph(buildSourceWithPropsLines(buildSourceWithOneClassPerClassDef(readFileSync(positionals[0], 'utf8'))));
const { graph, problems } = parseEditorGraph(buildSourceWithPropsLines(buildSourceWithClassLinesForClassMarks(buildSourceWithOneClassPerClassDef(readFileSync(positionals[0], 'utf8')))));
if (problems.length)
    throw new Error(problems.join('\n'));
const diagram = buildPathDiagram(graph);
const digits = parsePathNumber(values.path, diagram);
if (values.to !== undefined) {
    if (!graph.nodes.has(values.to))
        throw new Error(`Unknown block ${values.to}`);
}
// const routeIds = findPrintedRoute(diagram, digits, values.to);
let routeIds = findPrintedRoute(diagram, digits, values.to);
if (values.fromLevel !== undefined) {
    const lowestLevel = Number(values.fromLevel);
    const blocksBeforeTarget = routeIds.slice(0, -1);
    const startPlace = blocksBeforeTarget.findLastIndex((id) => (graph.nodes.get(id)!.level ?? 0) >= lowestLevel);
    if (startPlace === -1)
        throw new Error(`No block of level ${lowestLevel} or a larger number is before ${values.to} on path ${values.path}`);
    routeIds = routeIds.slice(startPlace);
}
if (values.includeAfter) {
    const edges = listRouteAndDownstreamEdges(routeIds, diagram.edges);
    process.stdout.write(buildSubsetSource(graph, [...new Set([...routeIds, ...edges.flat()])], edges));
}
else
    process.stdout.write(buildPathSource(graph, routeIds));
