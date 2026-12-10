import { Logger } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { ZodError } from "zod";
import { SETTING_DEFINITIONS } from "#server/core/settings/settings.constants";
import { InvalidSettingValueError } from "#server/core/settings/settings.errors";
import { SettingsRepository } from "#server/core/settings/settings.repository";
import { SettingsService } from "#server/core/settings/settings.service";

const KEY = "server.name";
const DEFAULT_NAME = "Nyte Server";
const CUSTOM_NAME = "Living Room";
const MAX_NAME_LENGTH = 64;

describe("SettingsService", (): void => {
  const repository = {
    find: vi.fn<SettingsRepository["find"]>(),
    upsert: vi.fn<SettingsRepository["upsert"]>(),
    delete: vi.fn<SettingsRepository["delete"]>()
  };
  const warn = vi.spyOn(Logger.prototype, "warn");
  let service: SettingsService;

  beforeEach(async (): Promise<void> => {
    vi.resetAllMocks();
    warn.mockImplementation((): void => {});
    const testingModule = await Test.createTestingModule({
      providers: [SettingsService, { provide: SettingsRepository, useValue: repository }]
    }).compile();
    service = testingModule.get(SettingsService);
  });

  afterAll((): void => {
    vi.restoreAllMocks();
  });

  it("returns the default without a warning when no value is stored", (): void => {
    repository.find.mockReturnValue({ found: false });

    expect(service.get(KEY)).toBe(DEFAULT_NAME);
    expect(repository.find).toHaveBeenCalledExactlyOnceWith(KEY);
    expect(warn).not.toHaveBeenCalled();
  });

  it("returns the stored value without a warning", (): void => {
    repository.find.mockReturnValue({ found: true, value: JSON.stringify(CUSTOM_NAME) });

    expect(service.get(KEY)).toBe(CUSTOM_NAME);
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([
    ["is not JSON", "{not json"],
    ["has the wrong type", "42"],
    ["breaks a constraint", '""']
  ])(
    "warns, returns the default, and keeps the row when the stored value %s",
    (_reason: string, value: string): void => {
      repository.find.mockReturnValue({ found: true, value });

      expect(service.get(KEY)).toBe(DEFAULT_NAME);
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        "The stored value for the server.name setting is invalid. Using the default value instead."
      );
      expect(repository.upsert).not.toHaveBeenCalled();
      expect(repository.delete).not.toHaveBeenCalled();
    }
  );

  it.each([
    ["a name", CUSTOM_NAME, CUSTOM_NAME],
    ["a name with surrounding whitespace", `  ${CUSTOM_NAME}  `, CUSTOM_NAME],
    ["a name of the maximum length", "a".repeat(MAX_NAME_LENGTH), "a".repeat(MAX_NAME_LENGTH)]
  ])("stores %s in its validated form", (_description: string, value: string, expected: string): void => {
    service.set(KEY, value);

    expect(repository.upsert).toHaveBeenCalledExactlyOnceWith(KEY, JSON.stringify(expected));
  });

  it.each([
    ["an empty name", ""],
    ["a blank name", "   "],
    ["a name over the maximum length", "a".repeat(MAX_NAME_LENGTH + 1)]
  ])("rejects %s without storing it", (_description: string, value: string): void => {
    expect((): void => service.set(KEY, value)).toThrow(
      expect.objectContaining({
        constructor: InvalidSettingValueError,
        name: "InvalidSettingValueError",
        message: "Invalid value for the server.name setting",
        key: KEY,
        cause: expect.any(ZodError)
      })
    );
    expect(repository.upsert).not.toHaveBeenCalled();
  });

  it("rejects a value of the wrong type at compile time and at runtime", (): void => {
    // @ts-expect-error -- The server name must be a string.
    expect((): void => service.set(KEY, 42)).toThrow(InvalidSettingValueError);
    expect(repository.upsert).not.toHaveBeenCalled();
  });

  it("infers key and value types from the definitions", (): void => {
    expectTypeOf(service.get<typeof KEY>).returns.toEqualTypeOf<string>();
    expectTypeOf(service.reset).parameter(0).toEqualTypeOf<keyof typeof SETTING_DEFINITIONS>();
    expectTypeOf<"unknown.key">().not.toExtend<Parameters<typeof service.get>[0]>();
  });

  it("resets a setting by deleting its stored value", (): void => {
    service.reset(KEY);

    expect(repository.delete).toHaveBeenCalledExactlyOnceWith(KEY);
  });
});

describe("SETTING_DEFINITIONS", (): void => {
  it.each(Object.entries(SETTING_DEFINITIONS))("has a valid default for %s", (_key, { schema, defaultValue }): void => {
    expect(schema.parse(defaultValue)).toEqual(defaultValue);
  });
});
