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
  "opfsUtil.randomFilename",
  "opfsUtil.treeList",
  "opfsUtil.rmfr",
  "opfsUtil.unlink",
  "opfsUtil.traverse",
  "opfsUtil.importDb",
  "OpfsDb.importDb",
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
    if (ts.isExpressionStatement(node)) {
      const expr = node.expression;
      if (
        ts.isCallExpression(expr) &&
        expr.expression.getText(source) ===
          "globalThis.sqlite3ApiBootstrap.initializers.push"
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

    // Let Rollup eliminate UI-only branches while keeping KVVFS unregistration.
    if (
      ts.isCallExpression(node) &&
      node.expression.getText(source) === "util.isUIThread"
    ) {
      return replace(node, "false");
    }

    // Disable only the JS Session bindings, keeping the SQLite engine intact.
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
  if (initializerCount !== unusedInitializers.size || aliasCount !== 249) {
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
      const trimmed = code.includes('SQLITE_VERSION "3.51.1"')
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
