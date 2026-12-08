import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from "@nestjs/swagger";
import {
  OPENAPI_API_VERSION,
  OPENAPI_DESCRIPTION,
  OPENAPI_DOCUMENT_PATH,
  OPENAPI_TITLE,
  OPENAPI_UI_PATH
} from "#server/core/openapi/openapi.constants";

/**
 * Builds the OpenAPI document for the routes registered in an application.
 *
 * @param {INestApplication} app - Application whose controllers are documented.
 * @returns {OpenAPIObject} The generated document, versioned by API rather than by server release.
 */
export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle(OPENAPI_TITLE)
    .setDescription(OPENAPI_DESCRIPTION)
    .setVersion(OPENAPI_API_VERSION)
    .build();

  return SwaggerModule.createDocument(app, config);
}

/**
 * Serves the Swagger UI and the OpenAPI document. These routes describe the API without granting
 * access to it, so protected routes must enforce their own authentication.
 *
 * @param {INestApplication} app - Application to document, before it starts listening.
 * @returns {void}
 */
export function configureOpenApi(app: INestApplication): void {
  SwaggerModule.setup(OPENAPI_UI_PATH, app, createOpenApiDocument(app), {
    jsonDocumentUrl: OPENAPI_DOCUMENT_PATH,
    raw: ["json"]
  });
}
