import { Module, type DynamicModule } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { DrizzleModule } from "@nestjs/drizzle";
import { DATA_DIRECTORY_ENVIRONMENT_VARIABLE } from "#server/core/configuration/configuration.constants";
import type { StartupEnvironment } from "#server/core/configuration/configuration.interfaces";
import { openDatabase } from "#server/core/database/database";
import { MIGRATIONS_DIRECTORY } from "#server/core/database/database.constants";
import type { NyteDatabase } from "#server/core/database/database.types";

/**
 * Registers the SQLite connection used by feature repositories.
 */
@Module({})
export class DatabaseModule {
  /**
   * Registers the shared database lifecycle at the application root.
   *
   * @param {string} [migrationsDirectory] - Directory containing Drizzle migration folders.
   * @returns {DynamicModule} The database module with the migrated SQLite connection.
   */
  public static forRoot(migrationsDirectory: string = MIGRATIONS_DIRECTORY): DynamicModule {
    return {
      module: DatabaseModule,
      imports: [
        DrizzleModule.forRootAsync({
          imports: [ConfigModule],
          inject: [ConfigService],
          useFactory: (config: ConfigService<StartupEnvironment>): { db: NyteDatabase } => ({
            db: openDatabase(
              config.getOrThrow(DATA_DIRECTORY_ENVIRONMENT_VARIABLE, { infer: true }),
              migrationsDirectory
            )
          })
        })
      ]
    };
  }
}
