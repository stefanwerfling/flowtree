export class Utils {
    static getPHPUuid() {
        return globalThis.crypto.randomUUID();
    }
    static vsprintf(format, args) {
        let index = 0;
        return format.replace(/%([%sd])/gu, (match, type) => {
            if (type === '%') {
                return '%';
            }
            if (index >= args.length) {
                return match;
            }
            const arg = args[index++];
            return type === 'd' ? String(Math.trunc(Number(arg))) : String(arg);
        });
    }
}
//# sourceMappingURL=Utils.js.map