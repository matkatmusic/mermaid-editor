import { test } from "bun:test";
import assert from "node:assert/strict";
import { createModuleFactory } from "./renderTestFakes.ts";

function test_a_module_factory_returns_the_given_exports(): void {
    const moduleExports = {};
    assert.equal(createModuleFactory(moduleExports)(), moduleExports);
}

test("test_a_module_factory_returns_the_given_exports", test_a_module_factory_returns_the_given_exports);
