// A fence is a line of three backticks. The lines between two fences are one code block, drawn left-justified with every space kept.
// The pattern also eats the line break before the opening fence and after the closing fence: the block is a block, so it breaks the line itself.
// It has one capture group, the code text, so label.split(pattern) gives text, code, text, code, ...
const LABEL_LINE_BREAK = String.raw`(?:<br\s*\/?>|\\n)`;
export const FENCED_CODE_BLOCK_PATTERN = new RegExp('(?:^|' + LABEL_LINE_BREAK + ')```' + LABEL_LINE_BREAK + '([\\s\\S]*?)' + LABEL_LINE_BREAK + '```(?:' + LABEL_LINE_BREAK + '|$)', 'gi');
export const CODE_LINE_BREAK_PATTERN = new RegExp(LABEL_LINE_BREAK, 'i');
export const CODE_BLOCK_STYLE = 'display:block;text-align:left;white-space:pre';

const HTML_CHARACTER_CODES: Record<string, string> = { '&': '#amp;', '<': '#lt;', '>': '#gt;' };

// Mermaid cannot read an empty block text, so Mermaid gets the block name as the text.
export function buildSourceWithEmptyTextsNamed(source: string) {
    return source.replace(/^([ \t]*([A-Za-z0-9_]+)(?:\[|\{\{?|\(\[))""/gm, '$1"$2"');
}

// Mermaid sizes each node before the page can change its text, so the code tag goes into the source that Mermaid gets.
// Only the render path uses this text; the file and the source editor keep the backticks.
export function buildSourceWithCodeTags(source: string) {
  // The first alternative takes a whole comment line, so the JSON of a props line stays as it is.
  // A click line holds a web address and no block text.
  // return source.replace(/^[ \t]*%%.*$|"[^"\n]*"/gm, (quoted) => {
  // return source.replace(/^[ \t]*(?:%%|click ).*$|"[^"\n]*"/gm, (quoted) => {
  return buildSourceWithEmptyTextsNamed(source).replace(/^[ \t]*(?:%%|click ).*$|"[^"\n]*"/gm, (quoted) => {
    if (!quoted.startsWith('"'))
      return quoted;
    const withBackticks = quoted.slice(1, -1).replace(/#96;/g, '`');
    // Mermaid reads "#word;" as a code. The Node text field reads only #quot; as one, so each other "#" is drawn as typed.
    // const withLiteralNumberSigns = withBackticks.replace(/#(?!quot;)(?=\w+;)/g, '#35;');
    // The field also reads #35; as "#".
    // const withLiteralNumberSigns = withBackticks.replace(/#(?!quot;|35;)(?=\w+;)/g, '#35;');
    // And #92; as a backslash.
    // const withLiteralNumberSigns = withBackticks.replace(/#(?!quot;|35;|92;)(?=\w+;)/g, '#35;');
    // And #60; as a less than sign.
    const withLiteralNumberSigns = withBackticks.replace(/#(?!quot;|35;|92;|60;)(?=\w+;)/g, '#35;');
    // Mermaid reads "&", "<" and ">" as HTML. The field shows them as typed; only a line break tag stays a tag.
    const withLiteralTags = withLiteralNumberSigns.replace(/<br\s*\/?>|[&<>]/gi, (found) => HTML_CHARACTER_CODES[found] ?? found);
    // const withCodeBlocks = withBackticks.replace(FENCED_CODE_BLOCK_PATTERN, (_block, codeText: string) => {
    // const withCodeBlocks = withLiteralNumberSigns.replace(FENCED_CODE_BLOCK_PATTERN, (_block, codeText: string) => {
    const withCodeBlocks = withLiteralTags.replace(FENCED_CODE_BLOCK_PATTERN, (_block, codeText: string) => {
      // const codeLines = codeText.split(CODE_LINE_BREAK_PATTERN).map((codeLine: string) => codeLine.replace(/&/g, '#amp;').replace(/</g, '#lt;').replace(/>/g, '#gt;').replace(/`/g, '#96;'));
      const codeLines = codeText.split(CODE_LINE_BREAK_PATTERN).map((codeLine: string) => codeLine.replace(/`/g, '#96;'));
      return `<code style='${CODE_BLOCK_STYLE}'>${codeLines.join('<br/>')}</code>`;
    });
    // const withCodeTags = withCodeBlocks.replace(/`([^`]+)`/g, (_span, codeText: string) => '<code>' + codeText.replace(/&/g, '#amp;').replace(/</g, '#lt;').replace(/>/g, '#gt;') + '</code>');
    const withCodeTags = withCodeBlocks.replace(/`([^`]+)`/g, '<code>$1</code>');
    // Mermaid reads the codes first, then a backslash and "n" as a line break: an empty span keeps the two apart.
    // const withBackslashesApart = withCodeTags.replace(/#92;(?=n)/g, '#92;<span></span>');
    // It also reads "fa:fa-car" as an icon and the text between "$$" and "$$" as a formula.
    // const withPartsApart = withCodeTags.replace(/#92;(?=n)|:(?=fa-)|\$(?=\$)/g, '$&<span></span>');
    // And "%%{" as the start of a setting line, which it cuts out of the diagram.
    const withPartsApart = withCodeTags.replace(/#92;(?=n)|:(?=fa-)|\$(?=\$)|%(?=%\{)/g, '$&<span></span>');
    // return '"' + withCodeTags.replace(/`/g, '#96;') + '"';
    // return '"' + withBackslashesApart.replace(/`/g, '#96;') + '"';
    return '"' + withPartsApart.replace(/`/g, '#96;') + '"';
  });
}

// Mermaid cuts the last ";" of a line that holds "style" or "classDef" and then ":#". In a label line, it must cut a spare one.
export function buildSourceWithSpareSemicolons(source: string) {
    const withClassDefSpares = source.replace(/^(?![ \t]*(?:classDef|style) ).*classDef.*:\S*#.*;/gm, '$&;');
    return withClassDefSpares.replace(/^(?![ \t]*(?:classDef|style) ).*style.*:\S*#.*;/gm, '$&;');
}

// Retired by task 76: this ran after Mermaid had sized the node, so the wider fixed-width text overflowed the box.
// export function applyCodeSpans(diagram: Element) {
//   for (const label of diagram.querySelectorAll('.nodeLabel')) {
//     const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
//     const textNodes: Text[] = [];
//     for (let current = walker.nextNode(); current; current = walker.nextNode())
//       textNodes.push(current as Text);
//     for (const textNode of textNodes) {
//       const parts = textNode.data.split(/`([^`]+)`/);
//       const hasCodeSpan = parts.length > 1;
//       if (!hasCodeSpan)
//         continue;
//       const pieces: (string | HTMLElement)[] = [];
//       for (let i = 0; i < parts.length; i++) {
//         const isCodeText = i % 2 === 1;
//         if (isCodeText) {
//           const code = document.createElement('code');
//           code.textContent = parts[i];
//           pieces.push(code);
//         }
//         else if (parts[i] !== '')
//           pieces.push(parts[i]);
//       }
//       textNode.replaceWith(...pieces);
//     }
//   }
// }
