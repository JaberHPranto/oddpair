/**
 * Offline fallback for `npx convex codegen`.
 *
 * Generates `convex/_generated` from the local `convex/` folder using Convex's
 * own templates, without contacting a deployment. Use it only when
 * `npx convex dev` isn't available (e.g. sandboxed CI); the next real
 * `npx convex dev` overwrites these files.
 */
import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";

const require = createRequire(import.meta.url);
// The templates aren't in convex's package exports, so resolve them by path.
const convexDir = dirname(require.resolve("convex/package.json"));
const templates = join(convexDir, "dist/cjs/cli/codegen_templates");
const { apiCodegen } = require(`${templates}/api.js`);
const { serverCodegen } = require(`${templates}/server.js`);

// Mirrors convex's dynamic data model template (that module pulls in CLI-only deps).
const DATA_MODEL_DTS = `/* eslint-disable */
/**
 * Generated data model types.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run \`npx convex dev\`.
 * @module
 */
import type { DataModelFromSchemaDefinition, DocumentByName, TableNamesInDataModel, SystemTableNames } from "convex/server";
import type { GenericId } from "convex/values";
import schema from "../schema.js";

export type TableNames = TableNamesInDataModel<DataModel>;
export type Doc<TableName extends TableNames> = DocumentByName<DataModel, TableName>;
export type Id<TableName extends TableNames | SystemTableNames> = GenericId<TableName>;
export type DataModel = DataModelFromSchemaDefinition<typeof schema>;
`;

const root = "convex";
const out = join(root, "_generated");
const SKIP = new Set(["schema.ts", "auth.config.ts", "convex.config.ts"]);

const MODULE_FILE = /\.(?:ts|js)$/u;
const NOT_MODULE_FILE = /\.(?:test|d)\.ts$/u;

function collect(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      return name.startsWith("_") ? [] : collect(full);
    }
    const isModule = MODULE_FILE.test(name) && !NOT_MODULE_FILE.test(name);
    return isModule && !SKIP.has(name) ? [relative(root, full)] : [];
  });
}

const modules = collect(root).sort();
const api = apiCodegen(modules, { useTypeScript: false });
const server = serverCodegen({ useTypeScript: false });

mkdirSync(out, { recursive: true });
writeFileSync(join(out, "api.d.ts"), api.DTS);
writeFileSync(join(out, "api.js"), api.JS);
writeFileSync(join(out, "server.d.ts"), server.DTS);
writeFileSync(join(out, "server.js"), server.JS);
writeFileSync(join(out, "dataModel.d.ts"), DATA_MODEL_DTS);
console.log(`Generated convex/_generated for ${modules.length} modules.`);
