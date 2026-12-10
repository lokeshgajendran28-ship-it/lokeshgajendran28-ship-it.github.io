// Pure calculations. The browser and the automated checks use the same functions.
export const count = new Intl.NumberFormat("en-IE");
const pounds = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 2 });
const decimal = new Intl.NumberFormat("en-IE", { maximumFractionDigits: 2 });
const percentage = new Intl.NumberFormat("en-IE", { style: "percent", maximumFractionDigits: 1 });
const number = value => value == null ? "—" : count.format(value);
const money = pence => pence == null ? "—" : pounds.format(pence / 100);
const amount = value => value == null ? "—" : decimal.format(value / 100);
const pct = value => value == null ? "—" : percentage.format(value);
const sum = (rows, value) => rows.reduce((total, row) => total + value(row), 0);
const kpi = (label, value, note = "") => ({ label, value, note });
const chart = (title, unit, points, format = number) => ({ title, unit, points, format });
const inDates = (date, start, end) => (!start || date >= start) && (!end || (date && date <= end));
const match = (filter, value) => !filter || filter === value;

function group(rows, key, getValue = () => 1) {
  const values = new Map();
  for (const row of rows) {
    const label = key(row);
    values.set(label, (values.get(label) ?? 0) + getValue(row));
  }
  return [...values];
}
const ranked = points => points.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
const chronological = points => points.sort((a, b) => a[0].localeCompare(b[0]));

function monthly(rows, getDate, getValue) {
  const points = chronological(group(rows.filter(row => getDate(row)), row => getDate(row).slice(0, 7), getValue));
  if (!points.length) return points;
  const values = new Map(points);
  const current = new Date(points[0][0] + "-01T00:00:00Z");
  const end = points.at(-1)[0];
  const months = [];
  while (current.toISOString().slice(0, 7) <= end) {
    const month = current.toISOString().slice(0, 7);
    months.push([month, values.get(month) ?? 0]);
    current.setUTCMonth(current.getUTCMonth() + 1);
  }
  return months;
}

export function evModel([history, counties], { year }) {
  // Select the latest available month in the chosen year. Compare the same
  // month one year earlier to avoid comparing a partial year with December.
  const selected = history.filter(([month]) => match(year, month.slice(0, 4))).at(-1);
  const [month, bev, phev] = selected ?? ["", 0, 0];
  const previousMonth = month ? (Number(month.slice(0, 4)) - 1) + month.slice(4) : "";
  const previous = history.find(([date]) => date === previousMonth);
  const previousTotal = previous ? previous[1] + previous[2] : 0;
  const total = bev + phev;
  const annual = new Map();
  for (const [date, battery, hybrid] of history) {
    if (!month || date <= month) annual.set(date.slice(0, 4), battery + hybrid);
  }
  const countyRank = ranked(group(counties, row => row[0], row => row[2]));
  return {
    kpis: [kpi("Registered EVs", number(total), month), kpi("Battery electric", number(bev)), kpi("Plug-in hybrid", number(phev)), kpi("Year-on-year change", pct(previousTotal ? (total - previousTotal) / previousTotal : null), previous ? "Compared with " + previousMonth : "No comparable prior month")],
    charts: [chart("Registered EV population by year", "Vehicles at latest available month of each year", [...annual]), chart("Vehicle type distribution", "Registered vehicles · " + month, [["BEV", bev], ["PHEV", phev]]), chart("Top counties · separate current snapshot", "Registered vehicles · unaffected by year filter", countyRank.slice(0, 10))],
    insight: total ? "Battery electric vehicles account for " + pct(bev / total) + " of the registered EV population in " + month + "." : "No registrations match this selection."
  };
}

export function retailModel([rows], { start, end, category }) {
  const selected = rows.filter(([date, , type]) => inDates(date, start, end) && match(category, type));
  const revenue = sum(selected, row => row[4]);
  const orders = new Set(selected.map(row => row[1])).size;
  const categories = ranked(group(selected, row => row[2], row => row[4]));
  const countries = ranked(group(selected, row => row[3], row => row[4]));
  return {
    kpis: [kpi("Revenue", money(revenue), "Positive merchandise sales"), kpi("Orders", number(orders), "Distinct invoice numbers"), kpi("Average order value", money(orders ? revenue / orders : null))],
    charts: [chart("Monthly sales", "Revenue in GBP", monthly(selected, row => row[0], row => row[4]), money), chart("Category performance", "Revenue in GBP", categories, money), chart("Top customer countries", "Revenue in GBP", countries.slice(0, 10), money)],
    insight: countries.length ? countries[0][0] + " leads the current selection with " + money(countries[0][1]) + " in positive merchandise sales." : "No orders match this selection."
  };
}

export function insuranceModel([rows], { brand, region }) {
  const selected = rows.filter(row => match(brand, row[0]) && match(region, row[1]));
  const total = sum(selected, row => row[2]);
  const bands = [["Under 1,000", 100000], ["1,000–4,999.99", 500000], ["5,000–9,999.99", 1000000], ["10,000–49,999.99", 5000000], ["50,000 or more", Infinity]];
  const distribution = bands.map(([label, ceiling], index) => [label, selected.filter(row => row[2] >= (bands[index - 1]?.[1] ?? 0) && row[2] < ceiling).length]);
  return {
    kpis: [kpi("Claim records", number(selected.length)), kpi("Average claim amount", amount(selected.length ? total / selected.length : null), "Source currency units"), kpi("Total claim amount", amount(total), "Source currency units")],
    charts: [chart("Claim amount distribution", "Claim records by amount band", selected.length ? distribution : []), chart("Claims by vehicle group", "Claim records", ranked(group(selected, row => row[0])).slice(0, 10)), chart("Claims by region code", "Claim records", ranked(group(selected, row => row[1])).slice(0, 10))],
    insight: selected.length ? pct(distribution[0][1] / selected.length) + " of selected claim records have an amount under 1,000 source currency units." : "No claim records match this selection."
  };
}

export function serviceModel([rows], { start, end, priority }) {
  const selected = rows.filter(([date, level]) => inDates(date, start, end) && match(priority, level));
  const resolved = selected.filter(row => row[2]);
  const timed = resolved.filter(row => row[3] != null);
  const sla = selected.filter(row => row[4] != null);
  const averageHours = timed.length ? sum(timed, row => row[3]) / timed.length / 60 : null;
  const slaRate = sla.length ? sum(sla, row => row[4]) / sla.length : null;
  return {
    kpis: [kpi("Incidents", number(selected.length)), kpi("Resolved incidents", number(resolved.length), "Resolution timestamp recorded"), kpi("Average resolution time", averageHours == null ? "—" : decimal.format(averageHours) + " h", number(timed.length) + " valid durations"), kpi("SLA compliance", pct(slaRate), number(sla.length) + " incidents with an SLA flag")],
    charts: [chart("Incidents opened by month", "Incidents", monthly(selected, row => row[0])), chart("Priority distribution", "Incidents", chronological(group(selected, row => row[1])))],
    insight: selected.length ? number(resolved.length) + " of " + number(selected.length) + " selected incidents have a recorded resolution timestamp." : "No incidents match this selection."
  };
}
