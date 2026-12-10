import type { z } from "zod";

/**
 * Describes how a setting is validated and which value it has until it is changed.
 *
 * @property {z.ZodType<Value, Value>} schema - Validates values before they are stored and after they are read.
 * Values must survive JSON serialization, and validating an already validated value must not change it.
 * @property {Value} defaultValue - Value used when no valid value is stored.
 */
export interface SettingDefinition<Value> {
  readonly schema: z.ZodType<Value, Value>;
  readonly defaultValue: Value;
}
