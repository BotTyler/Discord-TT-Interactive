import path from "node:path";
import pino from "pino";

const isProd = process.env.NODE_ENV === "production";
const prettyConsole = process.env.LOG_PRETTY ? process.env.LOG_PRETTY === "true" : !isProd; // pretty by default in dev, JSON in prod
const logDir = process.env.LOG_DIR ?? path.join(process.cwd(), "logs");
const level = process.env.LOG_LEVEL ?? "info";

// Console destination
const consoleStream = prettyConsole
  ? pino.transport({
      target: "pino-pretty",
      level: level,
      options: {
        colorize: true,
        translateTime: "SYS:yyyy-mm-dd HH:MM:ss.l",
        ignore: "pid,hostname",
      },
    })
  : pino.destination(1); // stdout, JSON (what Docker captures)

// Rotating file destination (always JSON)
const fileStream = pino.transport({
  target: "pino-roll",
  level: level,
  options: {
    file: path.join(logDir, "app"),
    extension: ".log",
    frequency: "daily",
    dateFormat: "yyyy-MM-dd",
    size: "10m",
    limit: { count: 14 },
    mkdir: true,
  },
});

export const logger = pino(
  {
    level: level,
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: {
      level: (label) => ({ level: label }), // "info" instead of 30
    },
    redact: ["req.headers.authorization", "req.headers.cookie", "*.password"],
  },
  pino.multistream([
    { level: level, stream: consoleStream },
    { level: level, stream: fileStream },
  ]),
);
