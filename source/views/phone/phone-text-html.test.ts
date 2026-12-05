import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildNodeNameHtml, encodeHtml, getLabelHtml, getTextHtml } from './phone-text-html.ts';
import { parseEditorGraph } from '../../model/editor-graph-parse.ts';

function assertEncodeHtmlEscapesTheFourHtmlCharacters(): void {
    // Scenario: ampersand, less-than, greater-than and quote each become an entity.
    assert.equal(encodeHtml('a&b<c>"d"'), 'a&amp;b&lt;c&gt;&quot;d&quot;');
}
test('test_encodeHtml_escapes_the_four_html_characters', assertEncodeHtmlEscapesTheFourHtmlCharacters);

function assertGetTextHtmlShowsSingleBackticksAsACodeSpan(): void {
    // Scenario: text in single backticks becomes a code element.
    assert.equal(getTextHtml('run `ls` now'), 'run <code>ls</code> now');
}
test('test_getTextHtml_shows_single_backticks_as_a_code_span', assertGetTextHtmlShowsSingleBackticksAsACodeSpan);

function assertGetTextHtmlShowsFencedTextAsACodeBlock(): void {
    // Scenario: the text between two fences becomes one code block element.
    const html = getTextHtml('before<br>```<br>code<br>```<br>after');
    assert.ok(html.includes('<code class="phone-code-block"'));
    assert.ok(html.includes('>code</code>'));
}
test('test_getTextHtml_shows_fenced_text_as_a_code_block', assertGetTextHtmlShowsFencedTextAsACodeBlock);

function assertGetLabelHtmlShowsTheNodeNameWhenTheLabelIsEmpty(): void {
    // Scenario: a node with no label shows its own name.
    const { graph } = parseEditorGraph('flowchart TD\n  B_ONE[" "]');
    graph.nodes.get('B_ONE')!.label = '';
    assert.equal(getLabelHtml('B_ONE', graph), 'B_ONE');
}
test('test_getLabelHtml_shows_the_node_name_when_the_label_is_empty', assertGetLabelHtmlShowsTheNodeNameWhenTheLabelIsEmpty);

function assertBuildNodeNameHtmlPutsTheNameInTheCopyButton(): void {
    // Scenario: the copy button holds the encoded node name.
    const html = buildNodeNameHtml('B_<ONE>');
    assert.ok(html.includes('data-copy-name="B_&lt;ONE&gt;"'));
}
test('test_buildNodeNameHtml_puts_the_name_in_the_copy_button', assertBuildNodeNameHtmlPutsTheNameInTheCopyButton);
