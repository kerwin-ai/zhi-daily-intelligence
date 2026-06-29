import { getMalaysiaNow } from "../services/time.js";

export function getDemoFinancialDashboard(reference = new Date()) {
  const now = getMalaysiaNow(reference);
  return {
    dataMode: "demo",
    delayed: true,
    timestamp: now.isoLocal,
    notice:
      "Illustrative market placeholders only. Connect a licensed financial-data provider before using this for decisions.",
    items: [
      market("USD/MYR", "4.7000", "+0.1%", "FX", now.isoLocal),
      market("SGD/MYR", "3.4800", "-0.1%", "FX", now.isoLocal),
      market("FBM KLCI", "1,600.00", "+0.2%", "Index", now.isoLocal),
      market("S&P 500", "5,500.00", "+0.3%", "Index", now.isoLocal),
      market("Brent crude", "85.00", "-0.4%", "Commodity", now.isoLocal),
      market("Gold", "2,350.00", "+0.2%", "Commodity", now.isoLocal),
      market("OPR", "3.00%", "unchanged", "Rate", now.isoLocal)
    ]
  };
}

export function getUnavailableFinancialDashboard(reference = new Date()) {
  const now = getMalaysiaNow(reference);
  return {
    dataMode: "live",
    delayed: true,
    timestamp: now.isoLocal,
    notice:
      "Live financial data is not configured. Add a licensed market-data provider before showing market prices publicly.",
    items: []
  };
}

export function getDemoEconomicCalendar(reference = new Date()) {
  const now = getMalaysiaNow(reference);
  return [
    calendarItem("eco_cpi", "Malaysia inflation release", "Malaysia", "Watch Closely", now.date, "Demo placeholder"),
    calendarItem("eco_bnm", "Bank Negara policy calendar", "Malaysia", "For Awareness", now.date, "Demo placeholder"),
    calendarItem("eco_us_rates", "Major central bank signals", "International", "Watch Closely", now.date, "Demo placeholder")
  ];
}

function market(symbol, value, change, assetClass, timestamp) {
  return {
    id: `market_${symbol.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
    symbol,
    value,
    change,
    assetClass,
    timestamp,
    isDemo: true,
    source: "Demo financial provider"
  };
}

function calendarItem(id, title, region, urgency, date, source) {
  return {
    id,
    title,
    region,
    urgency,
    date,
    source,
    isDemo: true
  };
}
