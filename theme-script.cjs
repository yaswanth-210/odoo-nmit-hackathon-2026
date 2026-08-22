const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

const replacements = [
    { p: /\btext-slate-100\b/g, r: 'text-slate-900 dark:text-slate-100' },
    { p: /\btext-slate-200\b/g, r: 'text-slate-800 dark:text-slate-200' },
    { p: /\btext-slate-300\b/g, r: 'text-slate-700 dark:text-slate-300' },
    { p: /\btext-slate-400\b/g, r: 'text-slate-600 dark:text-slate-400' },
    { p: /\bbg-slate-950\b/g, r: 'bg-white dark:bg-slate-950' },
    { p: /\bbg-slate-900\b/g, r: 'bg-slate-50 dark:bg-slate-900' },
    { p: /\bbg-slate-800\/50\b/g, r: 'bg-slate-100/50 dark:bg-slate-800/50' },
    { p: /\bbg-slate-800\b/g, r: 'bg-slate-100 dark:bg-slate-800' },
    { p: /\bbg-slate-700\b/g, r: 'bg-slate-200 dark:bg-slate-700' },
    { p: /\bborder-slate-800\/80\b/g, r: 'border-slate-300/80 dark:border-slate-800/80' },
    { p: /\bborder-slate-800\b/g, r: 'border-slate-200 dark:border-slate-800' },
    { p: /\bborder-slate-700\b/g, r: 'border-slate-300 dark:border-slate-700' },
    { p: /\bbg-\[#0a0a0c\]\b/g, r: 'bg-slate-50 dark:bg-[#0a0a0c]' },
    { p: /\bbg-\[#0a0f1c\]\b/g, r: 'bg-slate-100 dark:bg-[#0a0f1c]' },
    { p: /\bbg-\[#13131a\]\b/g, r: 'bg-white dark:bg-[#13131a]' },
    { p: /\bbg-\[#1a1a24\]\b/g, r: 'bg-slate-200 dark:bg-[#1a1a24]' },
    { p: /\bborder-\[#0a0f1c\]\b/g, r: 'border-slate-200 dark:border-[#0a0f1c]' },
    { p: /\btext-white\b/g, r: 'text-slate-900 dark:text-white' }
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
                // Negative lookbehinds won't easily work for arbitrary tailwind borders if multiple dark classes apply.
                // Simplified approach: just replace and then clean up duplicates like `dark:bg-slate-50 dark:bg-slate-900 dark:dark:`
                // Actually, if we just run it, some things might be matched. Let's do a simple regex without lookbehind, then cleanup.
                let tempContent = content;
                tempContent = tempContent.replaceAll('dark:text-slate-100', 'd_t_s100');
                tempContent = tempContent.replaceAll('dark:bg-slate-900', 'd_b_s900');

                // now replace
                tempContent = tempContent.replace(p, r);

                // restore
                tempContent = tempContent.replaceAll('d_t_s100', 'dark:text-slate-100');
                tempContent = tempContent.replaceAll('d_b_s900', 'dark:bg-slate-900');

                content = tempContent;
            }
            content = content.replace(/dark:dark:/g, 'dark:');

            if (content !== originalContent) {
                fs.writeFileSync(fullPath, content, 'utf8');
                console.log(`Updated ${fullPath}`);
            }
        }
    }
}

walk(srcDir);
