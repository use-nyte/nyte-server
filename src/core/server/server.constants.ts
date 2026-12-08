import { fileURLToPath } from "node:url";

export const PACKAGE_MANIFEST_PATH = fileURLToPath(new URL("../../../package.json", import.meta.url));
export const MISSING_VERSION_MESSAGE = "The package manifest has no version";

export const SERVER_IDENTIFIER = "nyte-server";
export const SERVER_CAPABILITIES = ["server.capabilities", "health.live"] as const;
