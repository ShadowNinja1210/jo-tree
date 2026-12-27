import type { TicketType } from "../../src/lib/ticket-fields";

export const typeName = (type: TicketType) => type[0].toUpperCase() + type.slice(1);
