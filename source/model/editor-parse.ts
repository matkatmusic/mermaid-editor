import type { EditorNode } from './editor-types.ts';

export function trimEditorQuotes(text: string) {
  return text.replace(/^"(.*)"$/, '$1');
}

// A typed " would end the quoted label in the source, so the source holds Mermaid's entity instead.
// A label that starts with a backtick is a Mermaid markdown string and fails to parse, so every typed backtick is stored as #96;.
export function encodeLabelQuotes(text: string) {
  // return text.replace(/"/g, '#quot;').replace(/`/g, '#96;');
  // A typed "#" that starts one of the label codes is stored as #35;, so the code name comes back as typed.
  // const withLiteralCodeNames = text.replace(/#(?=(?:quot|96|35);)/g, '#35;');
  // return withLiteralCodeNames.replace(/"/g, '#quot;').replace(/`/g, '#96;');
  // const withLiteralCodeNames = text.replace(/#(?=(?:quot|96|35|92);)/g, '#35;');
  const withLiteralCodeNames = text.replace(/#(?=(?:quot|96|35|92|60);)/g, '#35;');
  // A typed backslash before an "n" would read back as a line break.
  const withLiteralBackslashes = withLiteralCodeNames.replace(/\\(?=n)/g, '#92;');
  // And so would a typed line break tag.
  const withLiteralBreakTags = withLiteralBackslashes.replace(/<(?=br\s*\/?>)/gi, '#60;');
  // return withLiteralBackslashes.replace(/"/g, '#quot;').replace(/`/g, '#96;');
  return withLiteralBreakTags.replace(/"/g, '#quot;').replace(/`/g, '#96;');
}

// const LABEL_CODE_CHARACTERS: Record<string, string> = { quot: '"', '96': '`', '35': '#', '92': '\\' };
const LABEL_CODE_CHARACTERS: Record<string, string> = { quot: '"', '96': '`', '35': '#', '92': '\\', '60': '<' };

// Decode the line breaks first: a decoded backslash before an "n" is not one.
export function decodeLabelQuotes(label: string) {
  // return label.replace(/#quot;/g, '"').replace(/#96;/g, '`');
  // return label.replace(/#quot;/g, '"').replace(/#96;/g, '`').replace(/#35;/g, '#');
  // One pass: the text that a code uncovers is not a code.
  // return label.replace(/#(quot|96|35|92);/g, (_code, codeName: string) => LABEL_CODE_CHARACTERS[codeName]);
  return label.replace(/#(quot|96|35|92|60);/g, (_code, codeName: string) => LABEL_CODE_CHARACTERS[codeName]);
}

// The source keeps a node on one line, so a typed line break is stored as <br/>.
// A text that already used a literal \n (and no <br>) keeps using \n, so a no-op edit does not change the file.
export function encodeLabelLineBreaks(text: string, previousLabel = '') {
  const usesBackslashN = previousLabel.includes('\\n') && !/<br\s*\/?>/i.test(previousLabel);
  return text.replace(/\n/g, usesBackslashN ? '\\n' : '<br/>');
}

// Reads <br>, <br/> and <br /> (any case) and a literal \n; a save writes <br/>, or \n when the text used \n.
export function decodeLabelLineBreaks(label: string) {
  return label.replace(/<br\s*\/?>/gi, '\n').replace(/\\n/g, '\n');
}

// For one-line lists: a quote shows as a quote and every line break shows as a space.
export function getOneLineLabel(label: string) {
  // return decodeLabelQuotes(label).replace(/<br\s*\/?>/gi, ' ').replace(/\\n/g, ' ');
  return decodeLabelQuotes(label.replace(/<br\s*\/?>/gi, ' ').replace(/\\n/g, ' '));
}

// A hyphen is part of an id only between two id characters, so that "a-->b" ends the id before the arrow.
export const ID_PATTERN = '[A-Za-z0-9_]+(?:-[A-Za-z0-9_]+)*';
// Only "subgraph id" and "subgraph id [title]" give an id. A title with spaces and no id, or a title in quotes, gives none.
const SUBGRAPH_LINE_RE = new RegExp(`^\\s*subgraph\\s+(${ID_PATTERN})\\s*(?:\\[(.*)\\])?\\s*;?\\s*$`);

export function parseSubgraphLine(line: string) {
    const match = line.match(SUBGRAPH_LINE_RE);
    if (!match)
        return undefined;
    return { id: match[1], title: match[2] };
}

export function listSubgraphIds(lines: string[]) {
    const subgraphIds = new Set<string>();
    for (const line of lines) {
        // const match = line.match(/^\s*subgraph\s+([A-Za-z0-9_]+)/);
        // if (match)
        //     subgraphIds.add(match[1]);
        const subgraphLine = parseSubgraphLine(line);
        if (subgraphLine)
            subgraphIds.add(subgraphLine.id);
    }
    return subgraphIds;
}

export function parseEditorToken(token: string) {
  const match = token.match(/^([A-Za-z0-9_]+)([\s\S]*)$/);
  if (!match)
    return { id: token, shape: null as null | 'brace' | 'hexagon' | 'rect' | 'other', label: '' };
  const id = match[1];
  const rest = match[2].trim();
  const startsHexagon = rest.startsWith('{{');
  const endsHexagon = rest.endsWith('}}');
  const isHexagon = startsHexagon && endsHexagon;
  if (isHexagon)
    return { id, shape: 'hexagon' as const, label: trimEditorQuotes(rest.slice(2, -2)) };
  const startsBrace = rest.startsWith('{');
  const endsBrace = rest.endsWith('}');
  const isBrace = startsBrace && endsBrace;
  if (isBrace)
    return { id, shape: 'brace' as const, label: trimEditorQuotes(rest.slice(1, -1)) };
  const startsRound = rest.startsWith('([');
  const endsRound = rest.endsWith('])');
  const isRound = startsRound && endsRound;
  if (isRound)
    return { id, shape: 'other' as const, label: trimEditorQuotes(rest.slice(2, -2)) };
  const startsBracket = rest.startsWith('[');
  const endsBracket = rest.endsWith(']');
  const isBracket = startsBracket && endsBracket;
  if (isBracket)
    return { id, shape: 'rect' as const, label: trimEditorQuotes(rest.slice(1, -1)) };
  return { id, shape: null as null | 'brace' | 'hexagon' | 'rect' | 'other', label: '' };
}

export function getDeclarationRequirement(id: string) {
  const isChoice = id.startsWith('Q_CHOICE');
  if (isChoice)
    return 'start with "Q_CHOICE" and use bracket shape []';
  const isQuestion = id.startsWith('Q_');
  if (isQuestion)
    return 'start with "Q_" and use diamond shape {} or hexagon shape {{}}';
  const isBlock = id.startsWith('B_');
  if (isBlock)
    return 'start with "B_" and use bracket shape []';
  return 'use "Q_" with diamond shape {} or hexagon shape {{}} for a decision, "Q_CHOICE" with bracket shape [] for a choice, or "B_" with bracket shape [] for a static block';
}

export function validateDeclaration(id: string, shape: 'brace' | 'hexagon' | 'rect' | 'other', lineNumber: number, problems: string[]) {
  const subject = `Line ${lineNumber}: id "${id}"`;
  if (shape === 'other') {
    problems.push(`${subject} uses unsupported rounded/stadium shape; it must ${getDeclarationRequirement(id)}.`);
    return;
  }
  const isChoice = id.startsWith('Q_CHOICE');
  if (isChoice) {
    if (shape !== 'rect')
      problems.push(`${subject} is a choice and must use bracket shape [] (for example, ${id}["Choice"]).`);
    return;
  }
  const isQuestion = id.startsWith('Q_');
  if (isQuestion) {
    const isDecisionShape = shape === 'brace' || shape === 'hexagon';
    if (!isDecisionShape)
      problems.push(`${subject} is a decision and must use diamond shape {} or hexagon shape {{}} (for example, ${id}{{"Decision"}}).`);
    return;
  }
  const isBlock = id.startsWith('B_');
  if (isBlock) {
    if (shape !== 'rect')
      problems.push(`${subject} is a static block and must use bracket shape [] (for example, ${id}["Block"]).`);
    return;
  }
  problems.push(`${subject} has a non-compliant prefix; it must ${getDeclarationRequirement(id)}.`);
}

// An arrow inside a block text is not an arrow of the diagram. The result is as long as the line.
export function maskBlockTexts(line: string) {
    return line.replace(/(?<=[\[{(])"[^"]*"/g, (quotedText) => '"' + '_'.repeat(quotedText.length - 2) + '"');
}

export function parseEditorEdgeLine(line: string) {
  // Mermaid allows several edge segments per line (`A --> B --> C`); split them to match its render.
  // const separator = /\s--\s(?:"([^"]*)"|(.+?))\s-->\s|\s-->/g;
  // The label forms are `-- label -->` and `-->|label|`.
  const separator = /(?<!-)--\s+(?:"([^"]*)"|(.+?))\s*-->|\s*-->\s*\|(?:"([^"]*)"|([^|]*))\||\s-->/g;
  const tokens: string[] = [];
  const labels: (string | undefined)[] = [];
  let tokenStart = 0;
  const maskedLine = maskBlockTexts(line);
  // for (let match; (match = separator.exec(line));) {
  for (let match; (match = separator.exec(maskedLine));) {
    tokens.push(line.slice(tokenStart, match.index).trim());
    // labels.push(match[1] ?? match[2]?.trim());
    labels.push(match[1] ?? match[2]?.trim() ?? match[3] ?? match[4]?.trim());
    tokenStart = match.index + match[0].length;
  }
  if (tokens.length === 0)
    return null;
  tokens.push(line.slice(tokenStart).trim());
  let hasEmptyToken = false;
  for (const token of tokens) {
    const isEmpty = !token;
    if (isEmpty) {
      hasEmptyToken = true;
      break;
    }
  }
  if (hasEmptyToken)
    return null;
  const segments: { fromToken: string; label: string | undefined; toToken: string }[] = [];
  for (let index = 0; index < tokens.length - 1; index++)
    segments.push({ fromToken: tokens[index], label: labels[index], toToken: tokens[index + 1] });
  return segments;
}

// Retired by task 87 change: both decision shapes stay valid, so nothing rewrites { } to {{ }}.
// export function buildSourceWithHexagonDecisions(source: string) {
//   return source.split('\n').map((line) => line.replace(/^(\s*Q_[A-Za-z0-9_]*)\{(?!\{)(.*)\}(\s*)$/, '$1{{$2}}$3')).join('\n');
// }

export function getDeclarationSuffix(node: EditorNode) {
  if (node.kind === 'question')
    return node.isHexagon ? `{{"${node.label}"}}` : `{"${node.label}"}`;
  if (node.kind === 'choice')
    return `["${node.label}"]`;
  return `["${node.label}"]`;
}

export function isBlockOrChoiceId(id: string) {
    const isBlock = id.startsWith('B_');
    const isChoice = id.startsWith('Q_CHOICE_');
    return isBlock || isChoice;
}

export function isDecisionId(id: string) {
    const isQuestion = id.startsWith('Q_');
    const isChoice = id.startsWith('Q_CHOICE_');
    return isQuestion && !isChoice;
}

export function findNodeLineIndex(lines: string[], id: string) {
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    const startsWithId = trimmed.startsWith(id);
    const isNodeDefinition = startsWithId && ['[', '{', '('].includes(trimmed.charAt(id.length));
    if (isNodeDefinition)
      return i;
  }
  return -1;
}
