import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  getTrainDetails,
  getLiveTrainStatus,
  searchStation,
  trainsBetweenStations,
  getPNRStatus,
  checkSeatAvailability
} from "./irctc.js";

/**
 * Creates a fresh MCP server instance and registers tools.
 * Keep your server stateless; session is handled by the transport in index.ts.
 */
export function createServer() {
  const server = new McpServer({
    name: "irctc-train-mcp",
    version: "1.0.0"
  });

  // Tools

  server.registerTool(
    "search_stations",
    {
      title: "Search Station",
      description: "Search stations by name or code.",
      inputSchema: { q: z.string().describe("Query, e.g. 'delhi' or 'NDLS'") }
    },
    async ({ q }) => {
      const data = await searchStation(q);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.registerTool(
    "get_train_details",
    {
      title: "Get Train Details",
      description: "Fetch details for a given train number.",
      inputSchema: { trainNo: z.string().describe("Train number, e.g. '22924'") }
    },
    async ({ trainNo }) => {
      const data = await getTrainDetails(trainNo);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.registerTool(
    "get_live_status",
    {
      title: "Get Live Train Status",
      description: "Current running status of a given train number.",
      inputSchema: { trainNo: z.string() }
    },
    async ({ trainNo }) => {
      const data = await getLiveTrainStatus(trainNo);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.registerTool(
    "trains_between_stations",
    {
      title: "Trains Between Two Stations",
      description: "List trains between two station codes.",
      inputSchema: {
        from: z.string().describe("From station code, e.g. 'NDLS'"),
        to: z.string().describe("To station code, e.g. 'BCT'")
      }
    },
    async ({ from, to }) => {
      const data = await trainsBetweenStations(from, to);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.registerTool(
    "get_pnr_status",
    {
      title: "Get PNR Status",
      description: "Fetch reservation status by PNR number.",
      inputSchema: { pnrNumber: z.string().describe("PNR number (10 digits)") }
    },
    async ({ pnrNumber }) => {
      const data = await getPNRStatus(pnrNumber);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  server.registerTool(
    "check_seat_availability",
    {
      title: "Check Seat Availability",
      description: "Check seats on a date for a train/class between two stations.",
      inputSchema: {
        trainNo: z.string(),
        from: z.string(),
        to: z.string(),
        date: z.string().describe("YYYY-MM-DD"),
        classType: z.string().default("SL"),
        quota: z.string().default("GN")
      }
    },
    async ({ trainNo, from, to, date, classType, quota }) => {
      const data = await checkSeatAvailability(trainNo, from, to, date, classType, quota);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
  );

  // (Optional) placeholder for booking if you obtain official access
  server.registerTool(
    "book_ticket",
    {
      title: "Book Ticket (placeholder)",
      description: "Requires official IRCTC partner APIs—this is a non-functional stub.",
      inputSchema: { note: z.string().optional() }
    },
    async () => {
      return {
        content: [
          {
            type: "text",
            text:
              "Ticket booking is not available via this RapidAPI provider. If you have a booking-capable API, we can wire it here."
          }
        ]
      };
    }
  );

  return server;
}
