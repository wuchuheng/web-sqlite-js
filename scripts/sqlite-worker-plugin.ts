import ts from "typescript";
import type { Plugin } from "vite";

// Only the private Worker consumes SQLite's JS API. Keep OO1 and the regular OPFS VFS.
const unusedInitializers = new Set([
  "sqlite3.initWorker1API",
  "sqlite3.installOpfsSAHPoolVfs",
  "sqlite3.vtab",
]);

const unusedHelpers = new Set([
  "capi.sqlite3_wasmfs_opfs_dir",
  "capi.sqlite3_wasmfs_filename_is_persistent",
  "capi.sqlite3_js_db_uses_vfs",
  "capi.sqlite3_js_vfs_list",
  "capi.sqlite3_js_db_export",
  "capi.sqlite3_js_aggregate_context",
  "capi.sqlite3_js_posix_create_file",
  "capi.sqlite3_js_vfs_create_file",
  "capi.sqlite3_js_sql_to_string",
  "capi.sqlite3_db_config",
  "capi.sqlite3_config",
  "capi.sqlite3_auto_extension",
  "capi.sqlite3_cancel_auto_extension",
  "capi.sqlite3_reset_auto_extension",
  "capi.sqlite3changeset_new_js",
  "capi.sqlite3changeset_old_js",
  "opfsUtil.getResolvedPath",
  "opfsUtil.getDirForFilename",
  "opfsUtil.mkdir",
  "opfsUtil.entryExists",
  "opfsUtil.treeList",
  "opfsUtil.rmfr",
  "opfsUtil.unlink",
  "opfsUtil.traverse",
  "opfsUtil.importDb",
  "OpfsDb.importDb",
  "FS.createPreloadedFile",
  "FS.preloadFile",
]);

const unusedFsMembers = new Set([
  "mounts",
  "syncFSRequests",
  "isSocket",
  "major",
  "minor",
  "getMounts",
  "syncfs",
  "unmount",
  "statfs",
  "statfsStream",
  "statfsNode",
  "mkdirTree",
  "rename",
  "readdir",
  "lchmod",
  "chown",
  "lchown",
  "readFile",
  "writeFile",
  "chdir",
  "quit",
  "findObject",
  "analyzePath",
  "createPath",
  "createFile",
  "forceLoadFile",
  "createLazyFile",
  "createDataFile",
]);

// Emscripten's local _sqlite3* aliases are write-only. Recreate the Module
// properties from the actual exports, leaving malloc and the stack bindings alone.
const exportAlias =
  /^_(sqlite3\w+) = Module\[\s*"_\1"\s*\] =\s*wasmExports\["\1"\];$/;
const copyExports = `
  for (const name of Object.keys(wasmExports)) {
    if (name.startsWith("sqlite3")) Module["_" + name] = wasmExports[name];
  }
`;

function trimSqlite(code: string) {
  const source = ts.createSourceFile(
    "sqlite3.mjs",
    code,
    ts.ScriptTarget.Latest,
  );
  let output = "";
  let offset = 0;
  let aliasCount = 0;
  let initializerCount = 0;

  function replace(node: ts.Node, text = "") {
    output += code.slice(offset, node.getStart(source)) + text;
    offset = node.end;
  }

  function assignmentTarget(node: ts.Statement) {
    if (!ts.isExpressionStatement(node)) return "";
    const expr = node.expression;
    return ts.isBinaryExpression(expr) &&
      expr.operatorToken.kind === ts.SyntaxKind.EqualsToken
      ? expr.left.getText(source)
      : "";
  }

  function visit(node: ts.Node): void {
    // Only strip unused methods of Emscripten's FS. File-backed ATTACH and TEMP still use it.
    if (
      ts.isVariableDeclaration(node) &&
      node.name.getText(source) === "FS" &&
      node.initializer &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      const properties = node.initializer.properties;
      const keep = properties.filter(
        (prop) => !prop.name || !unusedFsMembers.has(prop.name.getText(source)),
      );
      if (properties.length - keep.length === unusedFsMembers.size) {
        replace(
          node.initializer,
          `{${keep.map((p) => p.getText(source)).join(",")}}`,
        );
      }
      return;
    }
    if (ts.isExpressionStatement(node)) {
      const expr = node.expression;
      if (
        ts.isCallExpression(expr) &&
        expr.expression.getText(source) ===
          "sqlite3ApiBootstrap.initializers.push"
      ) {
        const [init] = expr.arguments;
        if (
          init &&
          ts.isFunctionExpression(init) &&
          init.body.statements.some((stmt) =>
            unusedInitializers.has(assignmentTarget(stmt)),
          )
        ) {
          initializerCount++;
          return replace(node);
        }
      }

      const name = assignmentTarget(node);
      if (unusedHelpers.has(name)) return replace(node);
      if (
        name.startsWith("_sqlite3") &&
        exportAlias.test(node.getText(source))
      ) {
        replace(node, aliasCount === 0 ? copyExports : "");
        aliasCount++;
        return;
      }
    }

    // Mirror the Session exports removed in bundle-sqlite-assets.ts.
    if (
      ts.isPropertyAccessExpression(node) &&
      node.name.text === "sqlite3session_create"
    ) {
      const owner = node.expression.getText(source);
      if (owner === "wasm.exports" || owner === "capi") {
        return replace(node, "false");
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(source);
  if (initializerCount !== unusedInitializers.size || aliasCount !== 259) {
    return null;
  }
  return output + code.slice(offset);
}

export function sqliteWorkerPlugin(): Plugin {
  return {
    name: "sqlite-worker",
    enforce: "pre",
    transform(code, id) {
      if (!id.endsWith("/src/jswasm/sqlite3.mjs")) return;
      const trimmed = code.includes('SQLITE_VERSION "3.55.0"')
        ? trimSqlite(code)
        : null;
      if (!trimmed) {
        this.warn(
          "SQLite glue changed. Using the full Worker until the trim rules are reviewed.",
        );
      }
      return trimmed;
    },
  };
}
