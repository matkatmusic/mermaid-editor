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

// The class tools read only `class` lines, so each ":::name" of a loaded file becomes one.
export function buildSourceWithClassLinesForClassMarks(source: string) {
  const marks: { nodeId: string; className: string }[] = [];
  const lines: string[] = [];
  for (const line of source.split('\n')) {
    if (isCommented(line)) {
      lines.push(line);
      continue;
    }
    lines.push(line.replace(CLASS_MARK_PIECE_RE, (piece, nodeId, blockText, className) => {
      if (!className)
        return piece;
      marks.push({ nodeId, className });
      return nodeId + (blockText ?? '');
    }));
  }
  let result = lines.join('\n');
  for (const { nodeId, className } of marks) {
    // A `class` line that already names the block wins: it is the class that the picker shows.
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
  const lines = buildLinesWithoutNodeClass(source.split('\n'), nodeId);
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
