import ts from "typescript";

function isRelativeSpecifier(specifier: string): boolean {
    const startsWithCurrentFolder = specifier.startsWith("./");
    const startsWithParentFolder = specifier.startsWith("../");
    return startsWithCurrentFolder || startsWithParentFolder;
}

function addDefaultImportBinding(map: Map<string, string>, importClause: ts.ImportClause | undefined, specifier: string): void {
    const defaultName = importClause?.name;
    if (defaultName !== undefined) {
        map.set(defaultName.text, specifier);
    }
}

function addNamedImportBindings(map: Map<string, string>, importClause: ts.ImportClause | undefined, specifier: string): void {
    const namedBindings = importClause?.namedBindings;
    if (namedBindings === undefined) {
        return;
    }
    const isNamedImports = ts.isNamedImports(namedBindings);
    if (!isNamedImports) {
        return;
    }
    for (const element of namedBindings.elements) {
        map.set(element.name.text, specifier);
    }
}

function addRelativeImportBindings(map: Map<string, string>, statement: ts.ImportDeclaration): void {
    const moduleSpecifier = statement.moduleSpecifier;
    const isStringLiteral = ts.isStringLiteral(moduleSpecifier);
    if (!isStringLiteral) {
        return;
    }
    const specifier = moduleSpecifier.text;
    const isRelative = isRelativeSpecifier(specifier);
    if (!isRelative) {
        return;
    }
    addDefaultImportBinding(map, statement.importClause, specifier);
    addNamedImportBindings(map, statement.importClause, specifier);
}

export function getRelativeImportMap(sourceFile: ts.SourceFile): Map<string, string> {
    const map = new Map<string, string>();
    for (const statement of sourceFile.statements) {
        const isImportDeclaration = ts.isImportDeclaration(statement);
        if (isImportDeclaration) {
            addRelativeImportBindings(map, statement);
        }
    }
    return map;
}
