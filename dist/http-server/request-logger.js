"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestLogger = requestLogger;
function requestLogger() {
    return (req, res, next) => {
        if (process.env.SASR_HTTP_LOG === '0') {
            next();
            return;
        }
        const started = Date.now();
        const originalUrl = req.originalUrl || req.url;
        const isSdkPath = /^\/(account|common)\//.test(originalUrl);
        let responsePreview = '';
        if (isSdkPath) {
            const originalJson = res.json.bind(res);
            res.json = (payload) => {
                try {
                    responsePreview = JSON.stringify(payload).slice(0, 500);
                }
                catch {
                    responsePreview = '<unserialisable>';
                }
                return originalJson(payload);
            };
        }
        res.on('finish', () => {
            const ms = Date.now() - started;
            const status = res.statusCode;
            const marker = status >= 400 ? '!!' : '  ';
            let body = '';
            if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
                try {
                    body = `  body=${JSON.stringify(req.body).slice(0, 400)}`;
                }
                catch {
                    body = '  body=<unserialisable>';
                }
            }
            const reply = responsePreview ? `  -> ${responsePreview}` : '';
            console.log(`[http]${marker} ${req.method} ${originalUrl} -> ${status} (${ms}ms)${body}${reply}`);
        });
        next();
    };
}
//# sourceMappingURL=request-logger.js.map