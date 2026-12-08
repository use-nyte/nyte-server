import { fileURLToPath } from "node:url";

export const OPENAPI_TITLE = "Nyte Server API";
export const OPENAPI_DESCRIPTION = "HTTP API for Nyte's self-hosted server.";
export const OPENAPI_API_VERSION = "1.0.0";
export const OPENAPI_UI_PATH = "api/docs";
export const OPENAPI_DOCUMENT_PATH = "api/v1/openapi.json";
export const OPENAPI_SPECIFICATION_PATH = fileURLToPath(new URL("../../../docs/openapi/v1.json", import.meta.url));
