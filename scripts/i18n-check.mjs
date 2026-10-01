#!/usr/bin/env node
/**
 * i18n check (docs/i18n.md) — Thai is the source text and the key; en/zh are lookups.
 *
 *   node scripts/i18n-check.mjs            report problems, exit 1 if any
 *   node scripts/i18n-check.mjs --missing  print the missing keys as JSON ({ front: [...], back: [...] })
 *   --only=resources/js/pages/admin,…      check only these front-end paths (`--only=back` = back end only)
 *   --partial=path/prefix                  also read prefix.en.json / prefix.zh.json (work in progress)
 *
 * Front end (resources/js, TypeScript AST):
 *   - Thai JSX text, Thai string attributes (placeholder="…") and Thai template literals are errors:
 *     wrap them in t('…') / t('… {{x}} …', { x }).
 *   - every other Thai string literal (t('…') arguments and constants rendered through t()) must exist
 *     as a key in resources/js/locales/en.json and zh.json.
 *   - a literal that is data, not text (a stored value), is skipped with an `i18n-ignore` comment on the
 *     same or the previous line.
 * Back end: every __('…') / trans('…') key under app/ and routes/, plus the strings of config/user_manual.php,
 * must exist in lang/en.json and lang/zh.json.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';

const ROOT = new URL('..', import.meta.url).pathname;
const THAI = /[฀-๿]/;
const wantMissing = process.argv.includes('--missing');
const arg = (name) =>
    process.argv
        .find((a) => a.startsWith(`--${name}=`))
        ?.slice(name.length + 3);
const only = arg('only')?.split(',').filter(Boolean) ?? null;
const partial = arg('partial');
const checkBack = !only || only.includes('back');
const checkFront = !only || only.some((p) => p !== 'back');
const inScope = (rel) =>
    !only || only.some((p) => p !== 'back' && rel.startsWith(p));

const walk = (dir, exts) =>
    readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return walk(path, exts);
        return exts.some((e) => name.endsWith(e)) ? [path] : [];
    });
const load = (path) => JSON.parse(readFileSync(join(ROOT, path), 'utf8'));
const loadOptional = (path) => {
    try {
        return JSON.parse(
            readFileSync(
                path.startsWith('/') ? path : join(ROOT, path),
                'utf8',
            ),
        );
    } catch {
        return {};
    }
};
const norm = (text) => text.replace(/\s+/g, ' ').trim();

const problems = [];
const frontKeys = new Set();

// ---------------------------------------------------------------- front end
for (const file of checkFront
    ? walk(join(ROOT, 'resources/js'), ['.ts', '.tsx'])
    : []) {
    if (!inScope(relative(ROOT, file))) continue;
    if (
        file.includes('/locales/') ||
        file.includes('/routes/') ||
        file.includes('/actions/') ||
        file.includes('/wayfinder/')
    )
        continue;
    const text = readFileSync(file, 'utf8');
    if (!THAI.test(text)) continue;
    const lines = text.split('\n');
    const source = ts.createSourceFile(
        file,
        text,
        ts.ScriptTarget.Latest,
        true,
        file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    const rel = relative(ROOT, file);
    const at = (node) =>
        source.getLineAndCharacterOfPosition(node.getStart()).line;
    const ignored = (node) => {
        const line = at(node);
        return (
            /i18n-ignore/.test(lines[line] ?? '') ||
            /i18n-ignore/.test(lines[line - 1] ?? '')
        );
    };
    const report = (node, message) =>
        problems.push(`${rel}:${at(node) + 1}  ${message}`);

    const visit = (node) => {
        if (ts.isJsxText(node) && THAI.test(node.text) && !ignored(node)) {
            report(node, `JSX text not wrapped in t(): "${norm(node.text)}"`);
        } else if (
            ts.isTemplateExpression(node) &&
            THAI.test(node.getText()) &&
            !ignored(node)
        ) {
            report(
                node,
                `template literal with Thai — use t('… {{x}} …', { x }): ${norm(node.getText()).slice(0, 80)}`,
            );
        } else if (
            (ts.isStringLiteral(node) ||
                ts.isNoSubstitutionTemplateLiteral(node)) &&
            THAI.test(node.text) &&
            !ignored(node)
        ) {
            const parent = node.parent;
            if (ts.isJsxAttribute(parent)) {
                report(
                    node,
                    `JSX attribute not wrapped in t(): ${parent.name.getText()}="${node.text}"`,
                );
            } else if (
                !ts.isImportDeclaration(parent) &&
                !ts.isLiteralTypeNode(parent)
            ) {
                frontKeys.add(node.text);
            }
        }
        ts.forEachChild(node, visit);
    };
    visit(source);
}

// ---------------------------------------------------------------- back end
const backKeys = new Set();
const phpString = /(?:__|trans)\(\s*'((?:[^'\\]|\\.)*)'/g;
for (const file of checkBack
    ? [
          ...walk(join(ROOT, 'app'), ['.php']),
          ...walk(join(ROOT, 'routes'), ['.php']),
      ]
    : []) {
    for (const [, key] of readFileSync(file, 'utf8').matchAll(phpString)) {
        if (THAI.test(key))
            backKeys.add(key.replace(/\\'/g, "'").replace(/\\\\/g, '\\'));
    }
}
// config text that the server passes through __() (manual, brand, school)
for (const file of checkBack
    ? ['config/user_manual.php', 'config/awes.php']
    : []) {
    for (const [, key] of readFileSync(join(ROOT, file), 'utf8').matchAll(
        /'((?:[^'\\]|\\.)*)'/g,
    )) {
        if (THAI.test(key)) backKeys.add(key.replace(/\\'/g, "'"));
    }
}

// ---------------------------------------------------------------- compare
const missing = { front: new Set(), back: new Set() };
for (const { side, keys, dir } of [
    { side: 'front', keys: frontKeys, dir: 'resources/js/locales' },
    { side: 'back', keys: backKeys, dir: 'lang' },
]) {
    for (const locale of ['en', 'zh']) {
        const dict = {
            ...load(`${dir}/${locale}.json`),
            ...(partial ? loadOptional(`${partial}.${locale}.json`) : {}),
        };
        for (const key of keys) {
            if (!(key in dict) || dict[key] === '') missing[side].add(key);
        }
    }
}

if (wantMissing) {
    console.log(
        JSON.stringify(
            { front: [...missing.front], back: [...missing.back] },
            null,
            2,
        ),
    );
    process.exit(0);
}

for (const key of missing.front)
    problems.push(`missing in resources/js/locales/{en,zh}.json: "${key}"`);
for (const key of missing.back)
    problems.push(`missing in lang/{en,zh}.json: "${key}"`);

if (problems.length) {
    console.error(problems.join('\n'));
    console.error(`\n${problems.length} i18n problem(s)`);
    process.exit(1);
}
console.log(
    `i18n ok — ${frontKeys.size} front-end and ${backKeys.size} back-end strings in en + zh`,
);
