export class WebhookPath {
    static SEGMENT = /^[A-Za-z0-9._~-]+$/u;
    static PARAM = /^:[A-Za-z_][A-Za-z0-9_]*$/u;
    static normalize(path) {
        return path.split('/').filter((s) => s !== '').join('/');
    }
    static check(path) {
        const segments = WebhookPath.normalize(path).split('/').filter((s) => s !== '');
        if (segments.length === 0) {
            return 'enter a path, e.g. orders or orders/:id';
        }
        const names = new Set();
        for (const segment of segments) {
            if (WebhookPath.PARAM.test(segment)) {
                if (names.has(segment)) {
                    return `param ${segment} is used twice`;
                }
                names.add(segment);
            }
            else if (!WebhookPath.SEGMENT.test(segment)) {
                return `"${segment}": letters, digits, ".", "_", "~", "-" or :name only`;
            }
        }
        return null;
    }
    static match(pattern, path) {
        const want = WebhookPath.normalize(pattern).split('/');
        const got = WebhookPath.normalize(path).split('/');
        if (want.length !== got.length) {
            return null;
        }
        const params = {};
        for (let i = 0; i < want.length; i++) {
            const segment = want[i];
            if (WebhookPath.PARAM.test(segment)) {
                try {
                    params[segment.slice(1)] = decodeURIComponent(got[i]);
                }
                catch {
                    return null;
                }
            }
            else if (segment.toLowerCase() !== got[i].toLowerCase()) {
                return null;
            }
        }
        return params;
    }
    static fixedSegments(pattern) {
        return WebhookPath.normalize(pattern).split('/').filter((s) => !WebhookPath.PARAM.test(s)).length;
    }
}
//# sourceMappingURL=WebhookPath.js.map