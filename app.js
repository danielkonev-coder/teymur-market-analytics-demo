const instruments = [
  { ticker: "SPY", name: "SPDR S&P 500 ETF Trust", symbol: "AMEX:SPY" },
  { ticker: "QQQ", name: "Invesco QQQ Trust", symbol: "NASDAQ:QQQ" },
  { ticker: "AAPL", name: "Apple", symbol: "NASDAQ:AAPL" },
  { ticker: "NVDA", name: "NVIDIA", symbol: "NASDAQ:NVDA" },
];

const intervals = [
  { code: "D", label: "День" },
  { code: "W", label: "Неделя" },
];
const emaStudies = [10, 20, 50, 100, 200].map((length) => ({
  id: "MAExp@tv-basicstudies",
  inputs: { length },
}));
const charts = document.querySelector("#charts");
const symbols = document.querySelector("#symbols");
const description = document.querySelector("#mode-description");
const pairsButton = document.querySelector("#pairs-mode");
const gridButton = document.querySelector("#grid-mode");
const gridSymbols = [...instruments, ...instruments];
let observer;
let currentMode;

function mountWidget(body, instrument, interval, withEma = false) {
  const container = document.createElement("div");
  container.className = "tradingview-widget-container";
  const widget = document.createElement("div");
  widget.className = "tradingview-widget-container__widget";
  const credit = document.createElement("div");
  credit.className = "tradingview-widget-copyright";
  const link = document.createElement("a");
  link.href = "https://www.tradingview.com/symbols/" + instrument.symbol.replace(":", "-") + "/";
  link.target = "_blank";
  link.rel = "noopener nofollow";
  link.textContent = instrument.ticker + " на TradingView";
  credit.append(link);

  const notice = document.createElement("p");
  notice.className = "chart-note";
  notice.textContent = "Загружаем график…";
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
  script.textContent = JSON.stringify({
    autosize: true,
    symbol: instrument.symbol,
    interval: interval.code,
    timezone: "exchange",
    theme: "dark",
    backgroundColor: "#131722",
    style: "1",
    locale: "ru",
    hide_side_toolbar: true,
    hide_top_toolbar: true,
    allow_symbol_change: false,
    save_image: false,
    support_host: "https://www.tradingview.com",
    ...(withEma && { studies: emaStudies }),
  });

  function showUnavailable() {
    notice.hidden = false;
    notice.textContent = "График недоступен. Откройте инструмент на TradingView по ссылке ниже.";
  }

  const timer = setTimeout(showUnavailable, 15000);
  script.addEventListener("error", () => {
    clearTimeout(timer);
    showUnavailable();
  }, { once: true });
  script.addEventListener("load", () => {
    clearTimeout(timer);
    if (container.querySelector("iframe")) {
      notice.hidden = true;
    } else {
      showUnavailable();
    }
  }, { once: true });
  container.append(widget, credit, script);
  body.replaceChildren(container, notice);
}

function createChart(instrument, interval, slot) {
  const card = document.createElement("article");
  card.className = "chart";
  const header = document.createElement("div");
  header.className = "chart-title";
  const period = document.createElement("span");
  period.className = "chart-interval";
  period.textContent = interval.label + " · " + interval.code;
  const body = document.createElement("div");
  body.className = "chart-body";

  if (slot === undefined) {
    const heading = document.createElement("h3");
    heading.textContent = instrument.ticker;
    header.append(heading);
  } else {
    const select = document.createElement("select");
    select.setAttribute("aria-label", "Инструмент графика " + (slot + 1));
    for (const option of instruments) {
      select.add(new Option(option.ticker, option.ticker));
    }
    select.value = instrument.ticker;
    select.addEventListener("change", () => {
      const selected = instruments.find((item) => item.ticker === select.value);
      gridSymbols[slot] = selected;
      mountWidget(body, selected, interval);
    });
    header.append(select);
  }
  header.append(period);
  card.append(header, body);
  if (observer && slot === undefined) {
    body.dataset.ticker = instrument.ticker;
    body.dataset.interval = interval.code;
    observer.observe(body);
  } else {
    mountWidget(body, instrument, interval);
  }
  return card;
}

function renderPairs() {
  observer = new IntersectionObserver((entries, activeObserver) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      activeObserver.unobserve(entry.target);
      const instrument = instruments.find((item) => item.ticker === entry.target.dataset.ticker);
      const interval = intervals.find((item) => item.code === entry.target.dataset.interval);
      mountWidget(entry.target, instrument, interval, true);
    }
  }, { rootMargin: "200px" });
  for (const instrument of instruments) {
    const section = document.createElement("section");
    section.className = "instrument";
    section.id = "instrument-" + instrument.ticker;
    const title = document.createElement("h2");
    title.textContent = instrument.ticker;
    const name = document.createElement("span");
    name.textContent = " " + instrument.name;
    title.append(name);
    const pair = document.createElement("div");
    pair.className = "pair";
    pair.append(...intervals.map((interval) => createChart(instrument, interval)));
    section.append(title, pair);
    charts.append(section);
  }
}

function renderGrid() {
  const scroll = document.createElement("div");
  scroll.className = "grid-scroll";
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", "Сетка 4 × 2, на узких экранах прокручивается по горизонтали");
  const grid = document.createElement("div");
  grid.className = "grid";
  grid.append(...gridSymbols.map((instrument, index) =>
    createChart(instrument, intervals[Math.floor(index / instruments.length)], index)));
  scroll.append(grid);
  charts.append(scroll);
}

function setMode(mode) {
  if (mode === currentMode) return;
  currentMode = mode;
  observer?.disconnect();
  observer = undefined;
  charts.replaceChildren();
  const isPairs = mode === "pairs";
  pairsButton.setAttribute("aria-pressed", String(isPairs));
  gridButton.setAttribute("aria-pressed", String(!isPairs));
  symbols.hidden = !isPairs;
  description.textContent = isPairs
    ? "Дневной и недельный графики для каждого инструмента."
    : "Восемь графиков. Инструмент каждой панели можно выбрать отдельно.";
  if (isPairs) renderPairs();
  else renderGrid();
}

for (const instrument of instruments) {
  const link = document.createElement("a");
  link.href = "#instrument-" + instrument.ticker;
  link.textContent = instrument.ticker;
  symbols.append(link);
}
pairsButton.addEventListener("click", () => setMode("pairs"));
gridButton.addEventListener("click", () => setMode("grid"));
setMode("pairs");
