export const storageKey = "teymur.layouts.v1";

export const defaultPairs = Object.freeze(["SPY", "QQQ", "SMH", "XLG", "VIX", "IXIC", "XLK", "MAGS"]);

export const presets = Object.freeze([
  { id: "sp500", label: "S&P500", interval: "D", tickers: defaultPairs },
  { id: "nasdaq", label: "NASDAQ", interval: "W", tickers: Object.freeze(["NDQ", "IXIC", "QQQ", "TQQQ", "MAGS", "XLK", "VXN", "SQQQ"]) },
  { id: "breadth", label: "ШИРОТЫ", interval: "D", tickers: Object.freeze(["S5FD", "S5TW", "S5FI", "S5OH", "NDFD", "NDTW", "NDFI", "NDOH"]) },
  { id: "crypto", label: "КРИПТО", interval: "D", tickers: Object.freeze(["BTCUSDT", "MSTR", "COIN", "HUT", "RIOT", "CLSK", "MARA", "CRCL"]) },
]);

const symbols = new Map(Object.entries({
  SPY: "AMEX:SPY", QQQ: "NASDAQ:QQQ", SMH: "NASDAQ:SMH", XLG: "AMEX:XLG",
  VIX: "CBOE:VIX", IXIC: "NASDAQ:IXIC", XLK: "AMEX:XLK", MAGS: "CBOE:MAGS",
  NDQ: "TVC:NDQ", TQQQ: "NASDAQ:TQQQ", VXN: "CBOE:VXN", SQQQ: "NASDAQ:SQQQ",
  S5FD: "INDEX:S5FD", S5TW: "INDEX:S5TW", S5FI: "INDEX:S5FI", S5OH: "INDEX:S5OH",
  NDFD: "INDEX:NDFD", NDTW: "INDEX:NDTW", NDFI: "INDEX:NDFI", NDOH: "INDEX:NDOH",
  BTCUSDT: "BINANCE:BTCUSDT", MSTR: "NASDAQ:MSTR", COIN: "NASDAQ:COIN", HUT: "NASDAQ:HUT",
  RIOT: "NASDAQ:RIOT", CLSK: "NASDAQ:CLSK", MARA: "NASDAQ:MARA", CRCL: "NYSE:CRCL",
  AAPL: "NASDAQ:AAPL", NVDA: "NASDAQ:NVDA",
}));

// The widget rejects these exact series at both supported intervals (PR #25).
const tradingViewOnly = new Set(["CBOE:VIX", "NASDAQ:IXIC", "TVC:NDQ", "CBOE:VXN"]);
// The first possible 200th weekly close is February 5, 2027.
const earliestMagsWeeklyEma200 = Date.parse("2027-02-06T00:00:00Z");

export function chartNotice(symbol, interval, withEma, now = Date.now()) {
  if (tradingViewOnly.has(symbol)) return "tradingview-only";
  if (symbol === "CBOE:MAGS" && interval === "W" && withEma && now < earliestMagsWeeklyEma200) {
    return "short-history";
  }
  return null;
}

export function parseTicker(value) {
  if (typeof value !== "string") return null;
  const ticker = value.trim().toUpperCase();
  return /^[A-Z0-9_.!/$-]{1,24}(:[A-Z0-9_.!/$-]{1,32})?$/.test(ticker) ? ticker : null;
}

export function widgetSymbol(ticker) {
  // An unqualified code can identify several instruments. Require an exact source for custom tickers.
  return symbols.get(ticker) ?? (ticker.includes(":") ? ticker : null);
}

export function loadLayouts(serialized) {
  let saved;
  try {
    saved = JSON.parse(serialized);
  } catch {
    saved = null;
  }

  const pairs = Array.isArray(saved?.pairs)
    ? [...new Set(saved.pairs.map(parseTicker).filter(Boolean))]
    : [...defaultPairs];
  const grid = Object.fromEntries(presets.map(({ id, tickers }) => {
    const stored = saved?.grid?.[id];
    const valid = Array.isArray(stored) && stored.length === tickers.length
      && stored.every((ticker) => parseTicker(ticker) !== null);
    return [id, valid ? stored.map(parseTicker) : [...tickers]];
  }));
  const lastPreset = presets.find(({ id }) => id === saved?.lastPreset)?.id ?? presets[0].id;
  return { pairs, grid, lastPreset };
}

export function restorePreset(layouts, id) {
  const preset = presets.find((choice) => choice.id === id);
  layouts.grid[id] = [...preset.tickers];
}

export function moveTicker(tickers, from, to) {
  if (from === to || from < 0 || from >= tickers.length || to < 0 || to >= tickers.length) return;
  const [ticker] = tickers.splice(from, 1);
  tickers.splice(to, 0, ticker);
}
