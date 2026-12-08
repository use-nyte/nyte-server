import { fileURLToPath } from "node:url";

export const PACKAGE_MANIFEST_PATH = fileURLToPath(new URL("../../../package.json", import.meta.url));
export const MISSING_VERSION_MESSAGE = "The package manifest has no version";
