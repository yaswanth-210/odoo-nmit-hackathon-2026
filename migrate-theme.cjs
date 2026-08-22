const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

const replacements = [
    { p: /bg-slate-50 dark:bg-\[\#0a0a0c\]/g, r: 'bg-background' },
    { p: /bg-slate-100 dark:bg-\[\#0a0f1c\]/g, r: 'bg-surface' },
    { p: /bg-white dark:bg-\[\#13131a\]/g, r: 'bg-surface-raised' },
    { p: /bg-slate-200 dark:bg-\[\#1a1a24\]/g, r: 'bg-surface-elevated' },
    { p: /bg-slate-50 dark:bg-slate-900/g, r: 'bg-background' },
    { p: /bg-slate-100 dark:bg-slate-800/g, r: 'bg-surface-raised' },
    { p: /bg-slate-200 dark:bg-slate-700/g, r: 'bg-surface-elevated' },
    { p: /bg-white dark:bg-slate-950/g, r: 'bg-surface' },

    { p: /text-slate-900 dark:text-slate-100/g, r: 'text-primary' },
    { p: /text-slate-800 dark:text-slate-200/g, r: 'text-secondary' },
    { p: /text-slate-700 dark:text-slate-300/g, r: 'text-muted' },
    { p: /text-slate-600 dark:text-slate-400/g, r: 'text-subtle' },
    { p: /text-slate-900 dark:text-white/g, r: 'text-primary-strong' },

    { p: /border-slate-200 dark:border-\[\#0a0f1c\]/g, r: 'border-divider' },
    { p: /border-slate-200 dark:border-slate-800/g, r: 'border-divider' },
    { p: /border-slate-300 dark:border-slate-700/g, r: 'border-divider-strong' },

    // Alpha combinations
    { p: /border-slate-200\/50 dark:border-slate-800\/50/g, r: 'border-divider\/50' },
    { p: /border-slate-300\/80 dark:border-slate-800\/80/g, r: 'border-divider-strong\/80' },
    { p: /bg-slate-100\/50 dark:bg-slate-800\/50/g, r: 'bg-surface\/50' },
    { p: /bg-slate-200\/50 dark:bg-slate-950\/10/g, r: 'bg-surface-elevated\/50' },
];

function walk(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            walk(fullPath);
        } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let originalContent = content;

            for (const { p, r } of replacements) {
                content = content.replace(p, r);
            }

            if (content !== originalContent) {
                fs.writeFileSync(fullPath, content, 'utf8');
                console.log(`Migrated semantic colors in ${fullPath}`);
            }
        }
    }
}

walk(srcDir);
