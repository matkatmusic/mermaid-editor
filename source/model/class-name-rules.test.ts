import { test } from "node:test";
import assert from "node:assert/strict";
import { findClassDefLineProblem, findClassNameProblem } from "./class-name-rules.ts";

function assertNamesWithAllowedCharactersAreAccepted(): void {
    for (const name of ["high-level", "my_class", "my.class", "Yes-path", "a1", "default", "my-end", "x.end", "é"])
        assert.equal(findClassNameProblem(name), null, name);
}
test("test_names_with_letters_digits_hyphen_underscore_and_dot_are_accepted", assertNamesWithAllowedCharactersAreAccepted);

function assertNamesWithForbiddenCharactersAreRefused(): void {
    assert.equal(findClassNameProblem("a b"), 'A class name can not have a space.');
    assert.equal(findClassNameProblem("a,b"), 'A class name can not have ",". Use letters, digits, "-", "_" and ".".');
    assert.equal(findClassNameProblem("a:b"), 'A class name can not have ":". Use letters, digits, "-", "_" and ".".');
    assert.equal(findClassNameProblem('a"b'), 'A class name can not have """. Use letters, digits, "-", "_" and ".".');
}
test("test_a_name_with_a_space_comma_colon_or_quote_mark_is_refused_with_the_reason", assertNamesWithForbiddenCharactersAreRefused);

function assertNamesWithBadPartStartAreRefused(): void {
    for (const name of ["1a", "123", "-", "-1", ".a", "a.", "a..b", "a.1"])
        assert.equal(findClassNameProblem(name), 'Each part of a class name between dots must start with a letter or "_".', name);
}
test("test_a_name_whose_part_starts_with_a_digit_or_is_empty_is_refused", assertNamesWithBadPartStartAreRefused);

function assertNamesWithBadHyphenAreRefused(): void {
    for (const name of ["a--b", "a-.b"])
        assert.equal(findClassNameProblem(name), 'A class name can not have "--" or "-.".', name);
}
test("test_a_name_with_two_hyphens_or_a_hyphen_and_a_dot_is_refused", assertNamesWithBadHyphenAreRefused);

function assertMermaidReservedWordsAreRefused(): void {
    assert.equal(findClassNameProblem("end"), 'Mermaid uses "end" for itself. Use a different name.');
    assert.equal(findClassNameProblem("class-x"), 'Mermaid uses "class" for itself. Use a different name.');
    assert.equal(findClassNameProblem("click"), 'Mermaid uses "click" for itself. Use a different name.');
    assert.equal(findClassNameProblem("click-x"), null);
}
test("test_a_word_that_mermaid_uses_for_itself_is_refused", assertMermaidReservedWordsAreRefused);

function assertClassDefLineWithSpaceInNameIsRefused(): void {
    assert.equal(findClassDefLineProblem("classDef high-level job fill:#d9ff1a,stroke:#000000,fill:#3370ff"), 'The text after the class name "high-level" is not a style list. A class name can not have a space.');
}
test("test_a_class_def_line_with_a_space_in_the_name_is_refused", assertClassDefLineWithSpaceInNameIsRefused);

function assertClassDefLineWithBadNameNamesTheClass(): void {
    assert.equal(findClassDefLineProblem("classDef a:b fill:#ff0000"), 'Class name "a:b": A class name can not have ":". Use letters, digits, "-", "_" and ".".');
}
test("test_a_class_def_line_with_a_bad_name_names_the_class_in_the_reason", assertClassDefLineWithBadNameNamesTheClass);

function assertCorrectClassDefLinesHaveNoProblem(): void {
    for (const line of ["classDef high-level fill:#d9ff1a,stroke:#000000", "  classDef red fill : #ff0000 ;", "classDef a stroke-dasharray:5\\,5,fill:rgb(1,2,3)"])
        assert.equal(findClassDefLineProblem(line), null, line);
}
test("test_correct_class_def_lines_have_no_problem", assertCorrectClassDefLinesHaveNoProblem);
