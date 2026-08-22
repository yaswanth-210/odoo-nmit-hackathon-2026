const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

const replacements = [
    { p: /bg-\[#0a0a0c\]/g, r: 'bg-slate-50 dark:bg-[#0a0a0c]' },
    { p: /bg-\[#0a0f1c\]/g, r: 'bg-slate-100 dark:bg-[#0a0f1c]' },
    { p: /bg-\[#13131a\]/g, r: 'bg-white dark:bg-[#13131a]' },
    { p: /bg-\[#1a1a24\]/g, r: 'bg-slate-200 dark:bg-[#1a1a24]' },
    { p: /border-\[#0a0f1c\]/g, r: 'border-slate-200 dark:border-[#0a0f1c]' },
    { p: /bg-slate-950\/10/g, r: 'bg-slate-200/50 dark:bg-slate-950/10' },
    { p: /border-slate-800\/50/g, r: 'border-slate-200/50 dark:border-slate-800/50' }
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

            // We don't want to duplicate `dark:bg-[#0a0a0c]` if they already exist.
            for (const { p, r } of replacements) {
                content = content.replace(p, match => {
                    return r;
                });
            }

            // Deduplicate manually (it's safe enough since we just replaced)
            content = content.replace(/bg-slate-50 dark:bg-slate-50 dark:bg-\[#0a0a0c\]/g, 'bg-slate-50 dark:bg-[#0a0a0c]');
            content = content.replace(/(bg-slate-50 dark:)+bg-\[#0a0a0c\]/g, 'bg-slate-50 dark:bg-[#0a0a0c]');
            content = content.replace(/(bg-slate-100 dark:)+bg-\[#0a0f1c\]/g, 'bg-slate-100 dark:bg-[#0a0f1c]');
            content = content.replace(/(bg-white dark:)+bg-\[#13131a\]/g, 'bg-white dark:bg-[#13131a]');
            content = content.replace(/(bg-slate-200 dark:)+bg-\[#1a1a24\]/g, 'bg-slate-200 dark:bg-[#1a1a24]');

            if (content !== originalContent) {
                fs.writeFileSync(fullPath, content, 'utf8');
                console.log(`Fixed hex colors in ${fullPath}`);
            }
        }
    }
}

walk(srcDir);
