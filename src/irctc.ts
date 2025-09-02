/**
 * RapidAPI IRCTC client helpers.
 * Adjust endpoint paths as needed to match your provider.
 * The host/base URL here matches the pattern shown in your screenshot.
 */
type Query = Record<string, string | number | boolean | undefined>;

function buildUrl(path: string, query?: Query) {
  const base = process.env.RAPIDAPI_BASE_URL ?? `https://${process.env.RAPIDAPI_HOST}/api/v1`;
  const url = new URL(path.replace(/^\//, ""), base.endsWith("/") ? base : base + "/");
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined) url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

async function rapidGet(path: string, query?: Query) {
  const host = process.env.RAPIDAPI_HOST!;
  const key = process.env.RAPIDAPI_KEY!;
  if (!host || !key) {
    throw new Error("RapidAPI HOST/KEY missing. Ensure RAPIDAPI_HOST and RAPIDAPI_KEY are set.");
  }
  const url = buildUrl(path, query);
  const res = await fetch(url, {
    method: "GET",
    headers: {
      "x-rapidapi-key": key,
      "x-rapidapi-host": host
    }
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`RapidAPI GET ${url} failed: ${res.status} ${res.statusText} :: ${text}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    return text; // some providers return plain text on certain endpoints
  }
}

/** Tools you’ll wire into MCP server **/

export async function getTrainDetails(trainNo: string) {
  // e.g. GET /train-details?trainNo=22924
  return rapidGet("/train-details", { trainNo });
}

export async function getLiveTrainStatus(trainNo: string) {
  // many providers expect date/startDay — keep it simple; add extra params if needed
  // e.g. GET /live-train-status?trainNo=12951
  return rapidGet("/live-train-status", { trainNo });
}

export async function searchStation(query: string) {
  // e.g. GET /search-station?query=delhi
  return rapidGet("/search-station", { query });
}

export async function trainsBetweenStations(fromStation: string, toStation: string) {
  // e.g. GET /trains-between-stations?from=NDLS&to=BCT
  return rapidGet("/trains-between-stations", { from: fromStation, to: toStation });
}

export async function getPNRStatus(pnrNumber: string) {
  // e.g. GET /get-pnr-status?pnrNumber=1234567890
  return rapidGet("/get-pnr-status", { pnrNumber });
}

export async function checkSeatAvailability(trainNo: string, fromStation: string, toStation: string, date: string, classType = "SL", quota = "GN") {
  // e.g. GET /check-seat-availability?trainNo=12951&from=NDLS&to=BCT&date=2025-09-30&classType=SL&quota=GN
  return rapidGet("/check-seat-availability", { trainNo, from: fromStation, to: toStation, date, classType, quota });
}
