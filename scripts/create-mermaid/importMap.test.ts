import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { getRelativeImportMap } from "./importMap.ts";

function test_getRelativeImportMap_mapsDefaultAndNamedImportsOfRelativeModulesOnly(): void {
    const sourceFile = ts.createSourceFile("t.ts", 'import main, { a, b as c } from "./mod.ts";\nimport ts from "typescript";', ts.ScriptTarget.Latest, true);
    assert.deepEqual([...getRelativeImportMap(sourceFile)], [["main", "./mod.ts"], ["a", "./mod.ts"], ["c", "./mod.ts"]]);
}

test("test_getRelativeImportMap_mapsDefaultAndNamedImportsOfRelativeModulesOnly", test_getRelativeImportMap_mapsDefaultAndNamedImportsOfRelativeModulesOnly);
