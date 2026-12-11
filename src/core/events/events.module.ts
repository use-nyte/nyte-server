import { Module } from "@nestjs/common";
import { EventsService } from "#server/core/events/events.service";

/**
 * Shares one event service between the modules that import it.
 */
@Module({
  providers: [EventsService],
  exports: [EventsService]
})
export class EventsModule {}
