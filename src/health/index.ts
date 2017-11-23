export * from "./aggregate";
export * from "./format";
export * from "./types";

import { buildHealthReport } from "./aggregate";

export const collectHealth = buildHealthReport;
