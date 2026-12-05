import ts from "typescript";
import type { Chain } from "./walk-types.ts";

function formatParameters(parameters: readonly ts.ParameterDeclaration[]): string {
    const parameterTexts: string[] = [];
    for (const parameter of parameters) {
        parameterTexts.push(parameter.getText());
    }
    return parameterTexts.join(", ");
}

function buildFunctionBodyChain(topBoxId: string, topBoxLabel: string, body: ts.Block, importMap: Map<string, string>): Chain[] {
    if (body.statements.length === 0) {
        return [];
    }
    return [{ topBox: { id: topBoxId, label: topBoxLabel }, statements: body.statements }];
}

function buildFunctionDeclarationChains(statement: ts.FunctionDeclaration, importMap: Map<string, string>): Chain[] | null {
    const name = statement.name;
    if (name === undefined) {
        return null;
    }
    const body = statement.body;
    if (body === undefined) {
        return null;
    }
    const topBoxLabel = `${name.text}(${formatParameters(statement.parameters)})`;
    return buildFunctionBodyChain(`B_${name.text}`, topBoxLabel, body, importMap);
}

function buildArrowFunctionChains(nameNode: ts.BindingName, arrowFunction: ts.ArrowFunction, importMap: Map<string, string>): Chain[] | null {
    const isIdentifierName = ts.isIdentifier(nameNode);
    if (!isIdentifierName) {
        return null;
    }
    const topBoxId = `B_${nameNode.text}`;
    const topBoxLabel = `${nameNode.text}(${formatParameters(arrowFunction.parameters)})`;
    const isBlockBody = ts.isBlock(arrowFunction.body);
    if (isBlockBody) {
        return buildFunctionBodyChain(topBoxId, topBoxLabel, arrowFunction.body, importMap);
    }
    return [{ topBox: { id: topBoxId, label: topBoxLabel }, statements: [arrowFunction.body] }];
}

function buildDeclarationChains(declaration: ts.VariableDeclaration, importMap: Map<string, string>): Chain[] | null {
    const initializer = declaration.initializer;
    if (initializer === undefined) {
        return null;
    }
    const isArrowFunction = ts.isArrowFunction(initializer);
    if (!isArrowFunction) {
        return null;
    }
    return buildArrowFunctionChains(declaration.name, initializer, importMap);
}

function buildVariableStatementChains(statement: ts.VariableStatement, importMap: Map<string, string>): Chain[] | null {
    const declarations = statement.declarationList.declarations;
    const hasSingleDeclaration = declarations.length === 1;
    if (!hasSingleDeclaration) {
        return null;
    }
    return buildDeclarationChains(declarations[0], importMap);
}

function buildMethodChains(className: string, member: ts.MethodDeclaration, importMap: Map<string, string>): Chain[] {
    const body = member.body;
    if (body === undefined) {
        return [];
    }
    const memberName = member.name;
    const isIdentifierName = ts.isIdentifier(memberName);
    if (!isIdentifierName) {
        return [];
    }
    const topBoxId = `B_${className}_${memberName.text}`;
    const topBoxLabel = `${className}::${memberName.text}(${formatParameters(member.parameters)})`;
    return buildFunctionBodyChain(topBoxId, topBoxLabel, body, importMap);
}

function buildClassChains(statement: ts.ClassDeclaration, importMap: Map<string, string>): Chain[] | null {
    const className = statement.name;
    if (className === undefined) {
        return null;
    }
    const chains: Chain[] = [];
    for (const member of statement.members) {
        const isMethod = ts.isMethodDeclaration(member);
        if (isMethod) {
            chains.push(...buildMethodChains(className.text, member, importMap));
        }
    }
    return chains;
}

export function getFunctionLikeChains(statement: ts.Statement, importMap: Map<string, string>): Chain[] | null {
    const isFunctionDeclaration = ts.isFunctionDeclaration(statement);
    if (isFunctionDeclaration) {
        return buildFunctionDeclarationChains(statement, importMap);
    }
    const isVariableStatement = ts.isVariableStatement(statement);
    if (isVariableStatement) {
        return buildVariableStatementChains(statement, importMap);
    }
    const isClassDeclaration = ts.isClassDeclaration(statement);
    if (isClassDeclaration) {
        return buildClassChains(statement, importMap);
    }
    return null;
}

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
