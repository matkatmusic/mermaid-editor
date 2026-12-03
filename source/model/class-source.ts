import { CLASSDEF_LINE_RE, CLASS_LINE_RE, buildStyleText, isCommented, parseStyleProps } from './class-lines.ts';
// import { LevelColorKey } from './class-lines.ts';
import { LEVELS_OFF_VALUE, LEVELS_TOGGLE_KEY, LevelColorKey } from './class-lines.ts';
import { findClassOfNode } from './class-lines.ts';
import { ID_PATTERN } from './editor-parse.ts';

// A quote, a link text and a block text are matched as whole pieces, so a ":::" inside them is not a class mark.
const CLASS_MARK_PIECE_RE = new RegExp([
  '"[^"]*"',
  '\\|[^|]*\\|',
  `(?<nodeId>${ID_PATTERN})(?<blockText>[\\[({](?:"[^"]*"|[^"\\])}])*[\\])}]+)?:::(?<className>(?:(?!--|-\\.)[\\p{L}0-9_.-])+)(?=$|[\\s;&<=~]|--|-\\.)`,
  '[\\[({](?:"[^"]*"|[^"\\])}])*[\\])}]+',
].join('|'), 'gu');

// The ":::name" marks of one line. A comment line has none.
function listClassMarks(line: string) {
  if (isCommented(line))
    return [];
  const marks: { nodeId: string; className: string }[] = [];
  for (const match of line.matchAll(CLASS_MARK_PIECE_RE)) {
    const { nodeId, className } = match.groups!;
    if (className)
      marks.push({ nodeId, className });
  }
  return marks;
}

function buildLineWithoutClassMarks(line: string, isRemovedMarkOf: (nodeId: string) => boolean) {
  if (isCommented(line))
    return line;
  return line.replace(CLASS_MARK_PIECE_RE, (piece, nodeId, blockText, className) => {
    if (!className)
      return piece;
    if (!isRemovedMarkOf(nodeId))
      return piece;
    return nodeId + (blockText ?? '');
  });
}

// Each block with its color names from `class` lines and ":::" marks, and the first line of each name.
function listColorNamesOfBlocks(source: string) {
  const namesByNodeId = new Map<string, Map<string, number>>();
  for (const [lineIndex, line] of source.split('\n').entries()) {
    if (isCommented(line))
      continue;
    const classMatch = line.match(CLASS_LINE_RE);
    const uses = classMatch ? classMatch[2].split(',').map((nodeId) => ({ nodeId, className: classMatch[3] })) : listClassMarks(line);
    for (const { nodeId, className } of uses) {
      const names = namesByNodeId.get(nodeId) ?? new Map<string, number>();
      if (!names.has(className))
        names.set(className, lineIndex);
      namesByNodeId.set(nodeId, names);
    }
  }
  return namesByNodeId;
}

export function findTwoColorNameProblems(source: string) {
  const problems: string[] = [];
  for (const [nodeId, names] of listColorNamesOfBlocks(source)) {
    if (names.size < 2)
      continue;
    const [[firstName], [secondName, lineIndex]] = names;
    problems.push(`Line ${lineIndex + 1}: block "${nodeId}" has two color names: "${firstName}" and "${secondName}". A block can have only one.`);
  }
  return problems;
}

// The class tools read only `class` lines, so each ":::name" of a loaded file becomes one.
export function buildSourceWithClassLinesForClassMarks(source: string) {
  const colorNames = listColorNamesOfBlocks(source);
  // A block with two color names keeps its marks, so that the error can name them.
  const hasOneColorName = (nodeId: string) => colorNames.get(nodeId)!.size === 1;
  const sourceLines = source.split('\n');
  const marks = sourceLines.flatMap(listClassMarks).filter((mark) => hasOneColorName(mark.nodeId));
  let result = sourceLines.map((line) => buildLineWithoutClassMarks(line, hasOneColorName)).join('\n');
  for (const { nodeId, className } of marks) {
    if (findClassOfNode(result, nodeId) === null)
      result = buildSourceWithAssignedClass(result, nodeId, className);
  }
  return result;
}

// The editor reads "red,blue" as one class name, so each name gets its own classDef line.
export function buildSourceWithOneClassPerClassDef(source: string) {
  const result: string[] = [];
  for (const line of source.split('\n')) {
    const match = line.match(CLASSDEF_LINE_RE);
    const names = match?.[2].split(',') ?? [];
    // An empty name ("a, b") is not a list: the line stays and the drawer shows its error.
    const isNameList = names.length > 1 && names.every(Boolean);
    if (!isNameList) {
      result.push(line);
      continue;
    }
    for (const name of names)
      result.push(`${match![1]}classDef ${name} ${match![3]}`);
  }
  return result.join('\n');
}

function buildLinesWithoutNodeClass(lines: string[], nodeId: string) {
  const result: string[] = [];
  for (const line of lines) {
    const isLineCommented = isCommented(line);
    const match = line.match(CLASS_LINE_RE);
    const hasNoMatch = !match;
    const isUnrelated = isLineCommented || hasNoMatch;
    if (isUnrelated) {
      result.push(line);
      continue;
    }
    const ids = match![2].split(',');
    const withoutId: string[] = [];
    for (const id of ids) {
      const isOtherNode = id !== nodeId;
      if (isOtherNode)
        withoutId.push(id);
    }
    const isUnchanged = withoutId.length === ids.length;
    if (isUnchanged) {
      result.push(line);
      continue;
    }
    const isEmpty = withoutId.length === 0;
    if (isEmpty)
      result.push(`%% ${line.trim()}`);
    else
      result.push(`${match![1]}class ${withoutId.join(',')} ${match![3]}`);
  }
  return result;
}

export function buildSourceWithAssignedClass(source: string, nodeId: string, className: string | null) {
  // const lines = buildLinesWithoutNodeClass(source.split('\n'), nodeId);
  // A mark that stays would give the block a second color name.
  const unmarkedLines = source.split('\n').map((line) => buildLineWithoutClassMarks(line, (id) => id === nodeId));
  const lines = buildLinesWithoutNodeClass(unmarkedLines, nodeId);
  if (className === null)
    return lines.join('\n');
  let assigned = false;
  let lastClassLineIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    const isLineCommented = isCommented(lines[i]);
    if (isLineCommented)
      continue;
    const match = lines[i].match(CLASS_LINE_RE);
    if (!match)
      continue;
    lastClassLineIndex = i;
    if (match[3] === className) {
      lines[i] = `${match[1]}class ${match[2]},${nodeId} ${className}`;
      assigned = true;
    }
  }
  if (!assigned) {
    const newLine = `class ${nodeId} ${className}`;
    if (lastClassLineIndex === -1)
      lines.push(newLine);
    else
      lines.splice(lastClassLineIndex + 1, 0, newLine);
  }
  return lines.join('\n');
}

export function buildSourceWithCreatedClass(source: string, name: string, fill: string, stroke: string) {
  const lines = source.split('\n');
  const newLine = `classDef ${name} fill:${fill},stroke:${stroke}`;
  let lastClassDefLineIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    const isLineCommented = isCommented(lines[i]);
    if (isLineCommented)
      continue;
    const isClassDefLine = CLASSDEF_LINE_RE.test(lines[i]);
    if (isClassDefLine)
      lastClassDefLineIndex = i;
  }
  if (lastClassDefLineIndex === -1)
    lines.push(newLine);
  else
    lines.splice(lastClassDefLineIndex + 1, 0, newLine);
  return lines.join('\n');
}

export function buildSourceWithClassColors(source: string, name: string, fill: string, stroke: string) {
  const result: string[] = [];
  for (const line of source.split('\n')) {
    const isLineCommented = isCommented(line);
    const match = line.match(CLASSDEF_LINE_RE);
    const isOtherClass = match?.[2] !== name;
    const isUnrelated = isLineCommented || isOtherClass;
    if (isUnrelated) {
      result.push(line);
      continue;
    }
    const { order, props } = parseStyleProps(match![3]);
    const hasFill = order.includes('fill');
    if (!hasFill)
      order.push('fill');
    const hasStroke = order.includes('stroke');
    if (!hasStroke)
      order.push('stroke');
    props.fill = fill;
    props.stroke = stroke;
    result.push(`${match![1]}classDef ${name} ${buildStyleText(order, props)}`);
  }
  return result.join('\n');
}

export function buildSourceWithClassLevelColor(source: string, name: string, key: LevelColorKey, color: string) {
  const result: string[] = [];
  for (const line of source.split('\n')) {
    const match = line.match(CLASSDEF_LINE_RE);
    if (match?.[2] !== name) {
      result.push(line);
      continue;
    }
    const { order, props } = parseStyleProps(match[3]);
    if (!order.includes(key))
      order.push(key);
    props[key] = color;
    result.push(`${match[1]}classDef ${name} ${buildStyleText(order, props)}`);
  }
  return result.join('\n');
}

export function buildSourceWithClassLevelsToggle(source: string, name: string, isOn: boolean) {
  const result: string[] = [];
  for (const line of source.split('\n')) {
    const match = line.match(CLASSDEF_LINE_RE);
    if (match?.[2] !== name) {
      result.push(line);
      continue;
    }
    const { order, props } = parseStyleProps(match[3]);
    // const keys = order.filter((key) => key !== LEVELS_TOGGLE_KEY);
    const keys = order.filter((key) => key.split(':')[0] !== LEVELS_TOGGLE_KEY);
    if (!isOn) {
      keys.push(LEVELS_TOGGLE_KEY);
      props[LEVELS_TOGGLE_KEY] = LEVELS_OFF_VALUE;
    }
    result.push(`${match[1]}classDef ${name} ${buildStyleText(keys, props)}`);
  }
  return result.join('\n');
}

// Only the render path uses this text: Mermaid would put the unknown keys into the style of the drawn block.
// export function buildSourceWithoutClassLevelColors(source: string) {
export function buildSourceWithoutClassLevelKeys(source: string) {
  // const levelKeys: string[] = Object.values(LevelColorKey);
  const levelKeys: string[] = [...Object.values(LevelColorKey), LEVELS_TOGGLE_KEY];
  const result: string[] = [];
  for (const line of source.split('\n')) {
    const match = line.match(CLASSDEF_LINE_RE);
    if (!match) {
      result.push(line);
      continue;
    }
    const { order, props } = parseStyleProps(match[3]);
    // const keptKeys = order.filter((key) => !levelKeys.includes(key));
    const keptKeys = order.filter((key) => !levelKeys.includes(key.split(':')[0]));
    if (keptKeys.length === order.length) {
      result.push(line);
      continue;
    }
    result.push(`${match[1]}classDef ${match[2]} ${buildStyleText(keptKeys, props)}`);
  }
  return result.join('\n');
}

export function buildSourceWithRenamedClass(source: string, oldName: string, newName: string) {
  const result: string[] = [];
  for (const line of source.split('\n')) {
    const isLineCommented = isCommented(line);
    if (isLineCommented) {
      result.push(line);
      continue;
    }
    const classDefMatch = line.match(CLASSDEF_LINE_RE);
    const isRenamedDef = classDefMatch?.[2] === oldName;
    if (isRenamedDef) {
      result.push(`${classDefMatch![1]}classDef ${newName} ${classDefMatch![3]}`);
      continue;
    }
    const classMatch = line.match(CLASS_LINE_RE);
    const isRenamedAssignment = classMatch?.[3] === oldName;
    if (isRenamedAssignment)
      result.push(`${classMatch![1]}class ${classMatch![2]} ${newName}`);
    else
      result.push(line);
  }
  return result.join('\n');
}

export function buildSourceWithDeletedClass(source: string, name: string) {
  const result: string[] = [];
  for (const line of source.split('\n')) {
    const isLineCommented = isCommented(line);
    const match = line.match(CLASSDEF_LINE_RE);
    const isOtherClass = match?.[2] !== name;
    const isUnrelated = isLineCommented || isOtherClass;
    if (isUnrelated)
      result.push(line);
    else
      result.push(`%% ${line.trim()}`);
  }
  return result.join('\n');
}
