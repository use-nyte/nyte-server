/** The result of looking up a setting's serialized value in storage. */
export type StoredSetting = { readonly found: true; readonly value: string } | { readonly found: false };
