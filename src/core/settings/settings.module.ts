import { Module } from "@nestjs/common";
import { SettingsRepository } from "#server/core/settings/settings.repository";
import { SettingsService } from "#server/core/settings/settings.service";

/**
 * Shares persistent server settings with the modules that import it.
 */
@Module({
  providers: [SettingsRepository, SettingsService],
  exports: [SettingsService]
})
export class SettingsModule {}
