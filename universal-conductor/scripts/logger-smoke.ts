import { Logger } from "../conductor/utils/logger.js";

const logger = new Logger("conductor", "sess", "proj");
logger.journey({ hello: "world" });
await logger.cleanup();
console.log("logger_smoke_ok");
