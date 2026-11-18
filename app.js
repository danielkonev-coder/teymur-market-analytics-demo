import { chartNotice, loadLayouts, moveTicker, parseTicker, presets, restorePreset, storageKey, widgetSymbol } from "./layouts.mjs";

const intervals = { D: "День", W: "Неделя" };
const emaStudies = [10, 20, 50, 100, 200].map((length) => ({
  id: "MAExp@tv-basicstudies",
  inputs: { length },
}));

const charts = document.querySelector("#charts");
const symbols = document.querySelector("#symbols");
const presetButtons = document.querySelector("#presets");
const description = document.querySelector("#mode-description");
const pairsButton = document.querySelector("#pairs-mode");
const gridButton = document.querySelector("#grid-mode");
const themeButton = document.querySelector("#theme");
const editButton = document.querySelector("#edit-layout");
const editor = document.querySelector("#layout-editor");
const status = document.querySelector("#status");
const restoreDialog = document.querySelector("#restore-dialog");
let theme = "light";
let mode = "pairs";
let observer;
let restoreId;

function readLayouts() {
  try {
    return loadLayouts(localStorage.getItem(storageKey));
  } catch {
    status.textContent = "Хранилище браузера недоступно. Раскладки сохраняются до закрытия страницы.";
    return loadLayouts(null);
  }
}
const layouts = readLayouts();

function saveLayouts(message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(layouts));
    status.textContent = message;
  } catch {
    status.textContent = message + " Хранилище недоступно. Изменения действуют до закрытия страницы.";
  }
}

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}

function button(label, action, className = "button") {
  const node = element("button", className, label);
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}

function tradingViewLink(symbol, label) {
  const link = element("a", "", label);
  link.href = "https://www.tradingview.com/symbols/" + encodeURIComponent(symbol.replace(":", "-")) + "/";
  link.target = "_blank";
  link.rel = "noopener nofollow";
  return link;
}

function mountWidget(body, ticker, interval, withEma, symbol) {
  const container = element("div", "tradingview-widget-container");
  const widget = element("div", "tradingview-widget-container__widget");
  const credit = element("div", "tradingview-widget-copyright");
  credit.append(tradingViewLink(symbol, ticker + " на TradingView"));

  const notice = element("p", "chart-note", "Загружаем график…");
  const script = element("script");
  script.async = true;
  script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
  script.textContent = JSON.stringify({
    autosize: true,
    symbol,
    interval,
    timezone: "exchange",
    theme,
    backgroundColor: theme === "light" ? "#ffffff" : "#131722",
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
    notice.textContent = ticker + " · график TradingView не загрузился. Проверьте доступ к TradingView.";
  }

  const timer = setTimeout(showUnavailable, 15000);
  script.addEventListener("error", () => {
    clearTimeout(timer);
    showUnavailable();
  }, { once: true });
  script.addEventListener("load", () => {
    const frame = container.querySelector("iframe");
    if (!frame) {
      clearTimeout(timer);
      showUnavailable();
      return;
    }
    frame.title = ticker + " · " + intervals[interval] + " · TradingView";
    frame.addEventListener("load", () => {
      clearTimeout(timer);
      notice.hidden = true;
    }, { once: true });
  }, { once: true });
  container.append(widget, credit, script);
  body.replaceChildren(container, notice);
}

function createChart(ticker, interval, withEma) {
  const card = element("article", "chart");
  const header = element("div", "chart-title");
  const title = element(withEma ? "h3" : "h2", "", ticker);
  const symbol = widgetSymbol(ticker);
  if (symbol && ticker !== symbol) title.title = symbol;
  const period = element("span", "chart-interval", intervals[interval] + " · " + interval);
  header.append(title, period);
  const body = element("div", "chart-body");
  const notice = chartNotice(symbol, interval, withEma);

  if (notice === "tradingview-only") {
    const fallback = element("div", "chart-unavailable");
    fallback.append(
      element("p", "", "TradingView не показывает " + symbol + " во встроенных графиках."),
      tradingViewLink(symbol, "Открыть " + symbol + " на TradingView"),
    );
    body.append(fallback);
  } else if (!symbol) {
    body.append(element("p", "chart-note", ticker + " · нет точного тикера TradingView. Укажите код с биржей, например NASDAQ:AAPL."));
  } else if (observer) {
    body.dataset.ticker = ticker;
    body.dataset.interval = interval;
    body.dataset.ema = String(withEma);
    observer.observe(body);
  } else {
    mountWidget(body, ticker, interval, withEma, symbol);
  }

  card.append(header, body);
  if (notice === "short-history") {
    card.append(element("p", "chart-history-note", "Для EMA 200 пока не хватает истории MAGS. Нужны 200 недельных свечей."));
  }
  return card;
}

function renderPairs() {
  if (!layouts.pairs.length) {
    charts.append(element("p", "empty", "Список пуст. Добавьте тикер в настройках списка."));
  }
  for (const [index, ticker] of layouts.pairs.entries()) {
    const section = element("section", "instrument");
    section.id = "instrument-" + (index + 1);
    const link = element("a", "", ticker);
    link.href = "#" + section.id;
    symbols.append(link);
    const pair = element("div", "pair");
    pair.append(createChart(ticker, "D", true), createChart(ticker, "W", true));
    section.append(element("h2", "", ticker), pair);
    charts.append(section);
  }
}

function renderGrid() {
  const preset = presets.find(({ id }) => id === layouts.lastPreset);
  const scroll = element("div", "grid-scroll");
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", "Сетка 4 × 2. На узком экране прокручивается по горизонтали.");
  const grid = element("div", "grid");
  grid.append(...layouts.grid[preset.id].map((ticker) => createChart(ticker, preset.interval, false)));
  scroll.append(grid);
  charts.append(scroll);
}

function renderCharts() {
  observer?.disconnect();
  charts.replaceChildren();
  symbols.replaceChildren();
  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver((entries, activeObserver) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        activeObserver.unobserve(target);
        if (!target.isConnected) continue;
        const { ticker, interval, ema } = target.dataset;
        mountWidget(target, ticker, interval, ema === "true", widgetSymbol(ticker));
      }
    }, { rootMargin: "240px" });
  }
  if (mode === "pairs") renderPairs();
  else renderGrid();
}

function refreshLayout(message, focusId) {
  saveLayouts(message);
  renderEditor();
  renderCharts();
  if (focusId) document.getElementById(focusId)?.focus();
}

function tickerInput(label, value = "") {
  const input = element("input", "ticker-input");
  input.setAttribute("aria-label", label);
  input.value = value;
  input.maxLength = 57;
  input.required = true;
  input.autocomplete = "off";
  input.spellcheck = false;
  input.addEventListener("input", () => input.setCustomValidity(""));
  return input;
}

function tickerFrom(input) {
  const ticker = parseTicker(input.value);
  if (!ticker) {
    input.setCustomValidity("Введите тикер, например SPY или NASDAQ:AAPL.");
    input.reportValidity();
  }
  return ticker;
}

function renderEditor() {
  if (editor.hidden) return;
  editor.replaceChildren();
  const isPairs = mode === "pairs";
  const preset = presets.find(({ id }) => id === layouts.lastPreset);
  const tickers = isPairs ? layouts.pairs : layouts.grid[preset.id];

  const heading = element("div", "editor-heading");
  const title = element("h2", "", isPairs ? "Список D/W" : preset.label + " · " + intervals[preset.interval]);
  heading.append(title);
  if (isPairs) {
    const form = element("form", "ticker-form");
    const input = tickerInput("Новый тикер D/W");
    input.placeholder = "Например, NASDAQ:AAPL";
    input.id = "add-ticker";
    const submit = element("button", "button primary", "Добавить");
    form.append(input, submit);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const ticker = tickerFrom(input);
      if (!ticker) return;
      const symbol = widgetSymbol(ticker);
      if (tickers.some((item) => (widgetSymbol(item) ?? item) === (symbol ?? ticker))) {
        input.setCustomValidity("Этот инструмент уже есть в списке.");
        input.reportValidity();
        return;
      }
      tickers.push(ticker);
      refreshLayout(ticker + " добавлен.", "add-ticker");
    });
    heading.append(form);
  } else {
    const restore = button("Восстановить исходный набор", () => {
      restoreId = preset.id;
      restoreDialog.returnValue = "cancel";
      document.querySelector("#restore-description").textContent =
        "Состав и порядок панелей «" + preset.label + "» вернутся к исходным.";
      restoreDialog.showModal();
    });
    restore.id = "restore-preset";
    heading.append(restore);
  }

  const list = element("ol", "editor-list");
  for (const [index, ticker] of tickers.entries()) {
    const row = element("li", "editor-row");
    const form = element("form", "ticker-form");
    if (isPairs) {
      form.append(element("strong", "ticker-label", ticker));
    } else {
      const input = tickerInput("Тикер панели " + (index + 1), ticker);
      input.id = "ticker-" + index;
      form.append(input, element("button", "button", "Заменить"));
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const replacement = tickerFrom(input);
        if (!replacement) return;
        tickers[index] = replacement;
        refreshLayout("Панель " + (index + 1) + " · " + replacement + ".", input.id);
      });
    }
    const actions = element("div", "row-actions");
    for (const [offset, icon] of [[-1, "↑"], [1, "↓"]]) {
      const target = index + offset;
      const direction = offset < 0 ? "раньше" : "позже";
      const move = button(icon, () => {
        moveTicker(tickers, index, target);
        const nextTarget = target + offset;
        const nextOffset = nextTarget < 0 || nextTarget >= tickers.length ? -offset : offset;
        refreshLayout(ticker + " перемещён на позицию " + (target + 1) + ".", "move-" + target + "-" + nextOffset);
      });
      move.id = "move-" + index + "-" + offset;
      move.setAttribute("aria-label", "Переместить " + ticker + " с позиции " + (index + 1) + " " + direction);
      move.disabled = target < 0 || target >= tickers.length;
      actions.append(move);
    }
    if (isPairs) {
      const remove = button("Удалить", () => {
        tickers.splice(index, 1);
        refreshLayout(ticker + " удалён из списка.", "add-ticker");
      });
      remove.setAttribute("aria-label", "Удалить " + ticker);
      actions.append(remove);
    }
    row.append(form, actions);
    list.append(row);
  }
  editor.append(heading, list);
}

function renderPresets() {
  for (const node of presetButtons.children) {
    node.setAttribute("aria-pressed", String(node.dataset.preset === layouts.lastPreset));
  }
}

function setMode(nextMode) {
  mode = nextMode;
  const isPairs = mode === "pairs";
  pairsButton.setAttribute("aria-pressed", String(isPairs));
  gridButton.setAttribute("aria-pressed", String(!isPairs));
  symbols.hidden = !isPairs;
  presetButtons.hidden = isPairs;
  editButton.textContent = isPairs ? "Настроить список" : "Настроить набор";
  description.textContent = isPairs
    ? "Дневной график слева, недельный справа. EMA 10, 20, 50, 100 и 200."
    : "Четыре набора по восемь графиков. У каждого набора свой таймфрейм.";
  renderPresets();
  renderEditor();
  renderCharts();
}

for (const preset of presets) {
  const choice = button(preset.label + " · 1" + (preset.interval === "D" ? "Д" : "Н"), () => {
    if (preset.id === layouts.lastPreset) return;
    layouts.lastPreset = preset.id;
    refreshLayout("Выбран набор «" + preset.label + "».");
    renderPresets();
  });
  choice.dataset.preset = preset.id;
  presetButtons.append(choice);
}

pairsButton.addEventListener("click", () => { if (mode !== "pairs") setMode("pairs"); });
gridButton.addEventListener("click", () => { if (mode !== "grid") setMode("grid"); });
themeButton.addEventListener("click", () => {
  theme = theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  themeButton.setAttribute("aria-pressed", String(theme === "dark"));
  renderCharts();
});
editButton.addEventListener("click", () => {
  editor.hidden = !editor.hidden;
  editButton.setAttribute("aria-expanded", String(!editor.hidden));
  renderEditor();
});
restoreDialog.addEventListener("close", () => {
  if (restoreDialog.returnValue !== "restore") return;
  restorePreset(layouts, restoreId);
  refreshLayout("Исходный набор восстановлен.", "restore-preset");
});
setMode("pairs");
