enum BoxCategory {
    FuncDecl = "funcDecl",
    Decision = "decision",
    Expression = "expression",
    TrueBranch = "trueBranch",
    FalseBranch = "falseBranch",
}

function getClassDefLines(): string[] {
    return [
        "classDef fileRoot fill:#dee2e6,stroke:#495057,color:#000",
        "classDef funcDecl fill:#e5dbff,stroke:#7048e8,color:#000",
        "classDef decision fill:#fff3bf,stroke:#f08c00,color:#000",
        "classDef expression fill:#d0ebff,stroke:#1c7ed6,color:#000",
        "classDef trueBranch fill:#c3e6cb,stroke:#28a745,color:#000",
        "classDef falseBranch fill:#f5c6cb,stroke:#dc3545,color:#000",
    ];
}

function getAssignmentOrder(): BoxCategory[] {
    return [BoxCategory.FuncDecl, BoxCategory.Decision, BoxCategory.Expression, BoxCategory.TrueBranch, BoxCategory.FalseBranch];
}

function getBranchLabelCategory(id: string): BoxCategory {
    const isTrueBranch = id.endsWith("_Y");
    if (isTrueBranch) {
        return BoxCategory.TrueBranch;
    }
    return BoxCategory.FalseBranch;
}

function getBoxCategory(id: string, funcDeclIds: Set<string>): BoxCategory {
    const isBranchLabel = id.startsWith("Q_CHOICE_");
    if (isBranchLabel) {
        return getBranchLabelCategory(id);
    }
    const isDecision = id.startsWith("Q_");
    if (isDecision) {
        return BoxCategory.Decision;
    }
    const isFuncDecl = funcDeclIds.has(id);
    if (isFuncDecl) {
        return BoxCategory.FuncDecl;
    }
    return BoxCategory.Expression;
}

function createEmptyIdsByCategory(): Record<BoxCategory, string[]> {
    return {
        [BoxCategory.FuncDecl]: [],
        [BoxCategory.Decision]: [],
        [BoxCategory.Expression]: [],
        [BoxCategory.TrueBranch]: [],
        [BoxCategory.FalseBranch]: [],
    };
}

function collectBoxIdsByCategory(boxLines: string[], funcDeclIds: Set<string>): Record<BoxCategory, string[]> {
    const idsByCategory = createEmptyIdsByCategory();
    for (const line of boxLines) {
        const id = line.replace(/[[{].*$/, "");
        const category = getBoxCategory(id, funcDeclIds);
        idsByCategory[category].push(id);
    }
    return idsByCategory;
}

function buildClassAssignmentLines(idsByCategory: Record<BoxCategory, string[]>, fileBoxId: string): string[] {
    const classAssignments = [`class ${fileBoxId} fileRoot`];
    for (const category of getAssignmentOrder()) {
        const ids = idsByCategory[category];
        const hasIds = ids.length > 0;
        if (hasIds) {
            classAssignments.push(`class ${ids.join(",")} ${category}`);
        }
    }
    return classAssignments;
}

export function buildClassLines(boxLines: string[], funcDeclIds: Set<string>, fileBoxId: string): string[] {
    const idsByCategory = collectBoxIdsByCategory(boxLines, funcDeclIds);
    const classAssignments = buildClassAssignmentLines(idsByCategory, fileBoxId);
    return [...getClassDefLines(),...classAssignments];
}
