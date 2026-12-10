# Dashboard data and calculation notes

All CSVs represent the same observations as the associated JSON rows. JSON also contains a column list and an extract refresh date. The refresh date is not the observation date. The dashboards filter these local extracts without querying live APIs.

| Extract | Publisher and source | Grain and preparation |
| --- | --- | --- |
| ev-history | [Washington DOL Electric Vehicle Population Size History](https://data.wa.gov/Transportation/Electric-Vehicle-Population-Size-History/d886-d5q2) | One statewide month-end observation. BEV and PHEV must sum to the published total. The annual view takes the latest month available per year. YoY compares the same month of the prior year. |
| ev-counties | [Washington DOL Electric Vehicle Population Data](https://data.wa.gov/Transportation/Electric-Vehicle-Population-Data/f6w7-q2d2) | Current snapshot aggregated by county and EV type using the official API. Includes WA addresses only. Used for the latest county comparison independently of historical filtering. |
| retail | [Daqing Chen, UCI Online Retail](https://doi.org/10.24432/C5BW33), CC BY 4.0 | Invoice, ISO date, country and derived product category. Sum quantity × unit price in GBP pence, after removing cancellation invoices, non-positive amounts and non-merchandise codes. Treat an order as one unique invoice across the selected rows. |
| insurance | [CASdatasets freMTPL2 documentation](https://dutangc.perso.math.cnrs.fr/RRepository/pub/web/CASdatasets-manual.pdf) and [frequency/severity CSV mirror](https://huggingface.co/datasets/mabilton/fremtpl2) | One positive severity record per row. Policy join adds vehicle-group and region codes and retains unmatched rows as Unknown. Claim cost is expressed in hundredths of the source currency unit. No policy identifiers are published here. |
| service | [UCI Incident Management Process Enriched Event Log](https://archive.ics.uci.edu/dataset/498/incident+management+process+enriched+event+log), CC BY 4.0 | One row per anonymized incident, using earliest opening, latest resolution and the last modification's priority and SLA flag. Duration is elapsed minutes and has no business-hours adjustment. Known true SLA flags divided by known flags give the reported rate. |

Retail product categories are analytical groups inferred from product descriptions. The first matching rule in **projects/refresh_datasets.py** wins, and unmatched descriptions are Other merchandise. Merchandise stock codes use five digits and up to two trailing letters. Retail measures represent positive merchandise sales, excluding returns and service charges.

The service report uses the source's `made_sla` flag. The event log does not include agreed service targets, pause periods or a calendar for reconstructing that flag.

The published freMTPL2 CSV mirror labels its data GPL-2.0. The transformed insurance extracts retain that notice. See [the license text](insurance-LICENSE.txt) and the transformation script in projects/refresh_datasets.py.
