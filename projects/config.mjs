import { evModel, retailModel, insuranceModel, serviceModel } from "./models.mjs";

export const dashboards = {
  ev: {
    title: "Electric Vehicle Adoption", context: "Washington State · vehicle registrations",
    files: ["ev-history", "ev-counties"], model: evModel,
    filters: [{ id: "year", label: "Reporting year", options: ([rows]) => [...new Set(rows.map(row => row[0].slice(0, 4)))].reverse(), all: "Latest available" }],
    sources: [["DOL population history", "https://data.wa.gov/Transportation/Electric-Vehicle-Population-Size-History/d886-d5q2"], ["DOL vehicle snapshot", "https://data.wa.gov/Transportation/Electric-Vehicle-Population-Data/f6w7-q2d2"]],
    method: "Counts are registered vehicles, not sales or new registrations. Population KPIs use the latest month available in the chosen year. Year-on-year change compares the same month of the prior year. Each annual bar represents the latest available month of that year through the selected period. County rankings use the separate statewide vehicle-level snapshot and remain fixed when selecting a historical year."
  },
  retail: {
    title: "Retail Sales Analysis", context: "UK online retailer · positive merchandise sales",
    files: ["retail"], model: retailModel,
    filters: [{ id: "start", label: "From", date: true }, { id: "end", label: "Through", date: true }, { id: "category", label: "Category", column: 2 }],
    sources: [["Daqing Chen, UCI Online Retail · CC BY 4.0", "https://doi.org/10.24432/C5BW33"]],
    method: "Revenue is quantity × unit price in GBP, excluding cancellations, non-positive amounts and non-merchandise codes. Orders are distinct invoice IDs in the filtered lines. AOV uses filtered merchandise revenue per included invoice. Categories are derived from description keywords in the documented order. Country represents the customer's country. The first and last months may be partial."
  },
  insurance: {
    title: "Insurance Claims Analysis", context: "French motor third-party liability · claim severity",
    files: ["insurance"], model: insuranceModel,
    filters: [{ id: "brand", label: "Vehicle group", column: 0 }, { id: "region", label: "Region code", column: 1 }],
    sources: [["CASdatasets manual", "https://dutangc.perso.math.cnrs.fr/RRepository/pub/web/CASdatasets-manual.pdf"], ["freMTPL2 data mirror", "https://huggingface.co/datasets/mabilton/fremtpl2"]],
    method: "Each positive severity row is one claim record. Mean amount divides total claim cost by retained claim rows. Vehicle and region codes come from the matching policy; unmatched policies are grouped as Unknown. The extract lacks claim dates and claim-type labels, so the charts show amount bands, vehicle groups and regions. Amounts are labelled in source currency units."
  },
  service: {
    title: "IT Service Desk Analytics", context: "Anonymized public ServiceNow event log",
    files: ["service"], model: serviceModel,
    filters: [{ id: "start", label: "Opened from", date: true }, { id: "end", label: "Opened through", date: true }, { id: "priority", label: "Priority", column: 1 }],
    sources: [["UCI Incident Management Process Enriched Event Log", "https://archive.ics.uci.edu/dataset/498/incident+management+process+enriched+event+log"]],
    method: "Event rows are collapsed to one incident. The earliest opening and latest resolution timestamps determine the duration; missing or negative durations are excluded from the average. Resolution requires a recorded resolution timestamp. Priority and made_sla come from the last recorded modification. SLA compliance is the share flagged true among known flags; the source does not expose an SLA target or business-hours clock."
  }
};
