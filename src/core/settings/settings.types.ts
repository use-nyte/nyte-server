import type { z } from "zod";
import type { SETTING_DEFINITIONS } from "#server/core/settings/settings.constants";
import type { SettingDefinition } from "#server/core/settings/settings.interfaces";

/** The result of looking up a setting's serialized value in storage. */
export type StoredSetting = { readonly found: true; readonly value: string } | { readonly found: false };

/** The key of a defined setting. */
export type SettingKey = keyof typeof SETTING_DEFINITIONS;

/** The value type of each setting, inferred from its schema. */
export type SettingValues = {
  readonly [Key in SettingKey]: z.output<(typeof SETTING_DEFINITIONS)[Key]["schema"]>;
};

/** The setting definitions, with each default value tied to the type its schema produces. */
export type SettingDefinitions = {
  readonly [Key in SettingKey]: SettingDefinition<SettingValues[Key]>;
};
