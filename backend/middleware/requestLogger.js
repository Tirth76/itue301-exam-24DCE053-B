/**
 * Global request logger middleware.
 * Logs [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms] once the response finishes.
 */
const requestLogger = (req, res, next) => {
  const startNs = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    const timestamp = new Date().toISOString();
    console.log(
      `[${req.method}] ${req.originalUrl} ${res.statusCode} ${durationMs.toFixed(2)} ms (${timestamp})`
    );
  });

  next();
};

module.exports = requestLogger;
