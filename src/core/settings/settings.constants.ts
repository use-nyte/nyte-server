import { z } from "zod";

export const SERVER_NAME_SETTING = "server.name";
export const DEFAULT_SERVER_NAME = "Nyte Server";
export const MAX_SERVER_NAME_LENGTH = 64;

/** Every persistent setting, with the schema that validates it and the value used until it is changed. */
export const SETTING_DEFINITIONS = {
  [SERVER_NAME_SETTING]: {
    schema: z.string().trim().min(1).max(MAX_SERVER_NAME_LENGTH),
    defaultValue: DEFAULT_SERVER_NAME
  }
};
