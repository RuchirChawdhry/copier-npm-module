import { Project, Node } from "ts-morph";
import { join } from "node:path";
import { displayPath, excerpt, root, sourcePath } from "./source.mjs";

// Build an on-demand semantic project from the actual tsconfig, not a regex index.
function project() {
  return new Project({ tsConfigFilePath: join(root, "tsconfig.json") });
}

// Summarize named declarations and reference locations in project-relative form.
function location(node) {
  return {
    file: displayPath(node.getSourceFile().getFilePath()), start: node.getStart(),
    end: node.getEnd(), line: node.getStartLineNumber(), text: excerpt(node.getText()),
  };
}

// Discover named top-level declarations (including variables) with real syntax nodes.
function declarations(file) {
  return [
    ...file.getFunctions(), ...file.getClasses(), ...file.getInterfaces(),
    ...file.getTypeAliases(), ...file.getEnums(), ...file.getVariableDeclarations(),
  ];
}

// Search declared symbols across project files by case-insensitive name substring.
export function searchSymbols({ query, limit }) {
  const matches = [];
  for (const file of project().getSourceFiles()) {
    if (file.isDeclarationFile() || file.isInNodeModules() || file.isFromExternalLibrary()) continue;
    for (const node of declarations(file)) {
      const name = node.getName();
      if (!name?.toLowerCase().includes(query.toLowerCase())) continue;
      matches.push({ name, kind: node.getKindName(), ...location(node.getNameNode()) });
    }
  }
  return { engine: "ts-morph", matches: matches.slice(0, limit), truncated: matches.length > limit };
}

// Resolve an identifier at an exact UTF-16 offset and ask the language service for references.
export function findReferences({ path, offset, limit }) {
  const file = project().getSourceFileOrThrow(sourcePath(path));
  const node = file.getDescendantAtPos(offset);
  if (!Node.isIdentifier(node)) throw new Error("Offset must point to a named identifier.");
  const references = node.findReferencesAsNodes().filter((ref) => !ref.getSourceFile().isInNodeModules());
  return {
    engine: "ts-morph", name: node.getText(), truncated: references.length > limit,
    matches: references.slice(0, limit).map(location),
  };
}
