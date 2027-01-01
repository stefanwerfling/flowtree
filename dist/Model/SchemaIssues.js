export class SchemaIssues {
    static flatten(errors, path = '') {
        const issues = [];
        const hasMessage = errors.some((e) => typeof e === 'string');
        for (const error of errors) {
            if (typeof error === 'string') {
                issues.push({ path: path, message: error });
                continue;
            }
            for (const [key, sub] of Object.entries(error)) {
                if (hasMessage && key.startsWith('schema')) {
                    continue;
                }
                let kpath;
                if ((/^\d+$/u).test(key)) {
                    kpath = `${path}[${key}]`;
                }
                else {
                    kpath = path === '' ? key : `${path}.${key}`;
                }
                issues.push(...SchemaIssues.flatten(sub, kpath));
            }
        }
        return issues;
    }
}
//# sourceMappingURL=SchemaIssues.js.map