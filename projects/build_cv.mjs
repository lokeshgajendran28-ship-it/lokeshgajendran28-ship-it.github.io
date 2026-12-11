import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { crc32 } from "node:zlib";

const assets = fileURLToPath(new URL("../assets/", import.meta.url));
const name = "Lokesh Gajendran";
const tailored = process.argv.includes("--allianz");
const role = tailored
  ? "Target role: Data Insights Specialist | Data Analytics & Business Intelligence | Dublin, Ireland"
  : "Data Analyst | Business Intelligence | Reporting | Dublin, Ireland";
const title = tailored ? "Data Insights Specialist CV" : "Data Analytics CV";
const links = [
  ["lokesh.gajendran28@gmail.com", "mailto:lokesh.gajendran28@gmail.com"],
  ["Portfolio", "https://lokeshgajendran28-ship-it.github.io/"],
  ["LinkedIn", "https://www.linkedin.com/in/lokesh-gajendran/"],
  ["GitHub", "https://github.com/lokeshgajendran28-ship-it"]
];
const sections = [
  ["Professional Profile", [
    tailored
      ? "Dublin-based data analyst with an MSc in Data Analytics and experience in SQL Server and enterprise IT operations. Brings a focus on KPI reporting, data quality and stakeholder communication, with SQL, Excel, Power BI and Tableau skills. Independent analytics projects include motor claims severity, sales trends and service desk performance."
      : "Dublin-based data analyst with an MSc in Data Analytics and experience in SQL Server, enterprise IT operations and business intelligence. Uses SQL, Python, Excel and BI tools to prepare data, analyse trends and communicate findings. Academic work includes classification, explainable machine learning and score prediction."
  ]],
  ["Professional Experience", [
    ["DLK Software Solution | Data Analyst Intern", "June 2024 - June 2025"],
    ["Infosys Limited | Systems Associate, progressing to Senior Systems Associate", "December 2021 - April 2024"],
    "Delivered L2/L3 production and cloud support. Monitored SQL Server databases and assisted with query optimisation, performance troubleshooting and backup validation.",
    "Managed incident, problem and change workflows in ServiceNow, investigated root causes and summarised incident impact for stakeholders.",
    "Supported AWS storage and migration work, refined Jira requirements and maintained technical documentation."
  ]],
  ["Education", [
    ["MSc Data Analytics | Dublin Business School, Ireland", "2025 - 2026"],
    ["BSc Computer Science | D.R.B.C.C.C. Hindu College, India", "2018 - 2021"]
  ]],
  ["Selected Projects", [
    ...(tailored ? ["Motor Insurance Claims Analysis (independent) - Analysed claim severity and amount bands across vehicle groups and regions using public French motor liability data."] : []),
    "Electric Vehicle Adoption Analysis (independent) - Analysed Washington State registrations by year, powertrain and county. Separately built a Tableau dashboard with interactive EV adoption KPIs.",
    "Explainable ML for Anemia Classification (MSc dissertation) - Compared classifiers on NHANES records and used SHAP to examine feature contributions.",
    "BBL First-Innings Score Prediction - Engineered match and venue features from historical Big Bash League data and cross-validated score prediction models.",
    tailored
      ? "Retail and IT Service Desk Analytics (independent) - Built interactive reports on sales and incident trends using public data."
      : "Retail, Insurance and IT Service Desk Analytics (independent) - Built interactive reports on sales, claims severity and incident trends using public data."
  ]],
  ["Technical Skills", [
    "SQL, SQL Server, Python, Pandas, NumPy, Scikit-learn, Microsoft Excel, Power BI, Tableau, data cleaning, exploratory data analysis, data visualisation and machine learning.",
    "Infosys certifications: MySQL Associate and DB2 Programmer."
  ]]
];

const escape = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const word = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const packageRel = "http://schemas.openxmlformats.org/package/2006/relationships";
const relationship = (id, type, target, external = false) => `<Relationship Id="${id}" Type="${rel}/${type}" Target="${escape(target)}"${external ? ' TargetMode="External"' : ""}/>`;
const run = (text, formatting = "") => `<w:r>${formatting && "<w:rPr>" + formatting + "</w:rPr>"}<w:t xml:space="preserve">${escape(text)}</w:t></w:r>`;
const paragraph = (content, style = "") => `<w:p>${style && '<w:pPr><w:pStyle w:val="' + style + '"/></w:pPr>'}${content}</w:p>`;
const contactRuns = links.map(([label], i) => `<w:hyperlink r:id="link${i}">${run(label, '<w:u w:val="single"/>')}</w:hyperlink>`).join(run(" | "));
const body = [
  paragraph(run(name), "Title"), paragraph(run(role)), paragraph(contactRuns),
  ...sections.flatMap(([heading, entries]) => [
    paragraph(run(heading), "Heading1"),
    ...entries.map(entry => paragraph(Array.isArray(entry) ? run(entry[0], "<w:b/>") + run(" | " + entry[1]) : run(entry)))
  ])
].join("");
const files = {
  "[Content_Types].xml": `${xml}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`,
  "_rels/.rels": `${xml}<Relationships xmlns="${packageRel}">${relationship("doc", "officeDocument", "word/document.xml")}</Relationships>`,
  "word/_rels/document.xml.rels": `${xml}<Relationships xmlns="${packageRel}">${relationship("styles", "styles", "styles.xml")}${links.map(([, url], i) => relationship("link" + i, "hyperlink", url, true)).join("")}</Relationships>`,
  "word/document.xml": `${xml}<w:document xmlns:w="${word}" xmlns:r="${rel}"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="780" w:right="880" w:bottom="780" w:left="880" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`,
  "word/styles.xml": `${xml}<w:styles xmlns:w="${word}">
    <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:spacing w:after="74" w:line="260" w:lineRule="auto"/></w:pPr><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr></w:style>
    <w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="50"/></w:rPr></w:style>
    <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="155" w:after="50"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="24"/></w:rPr></w:style>
  </w:styles>`
};

// Write the small Open XML package as an uncompressed ZIP.
function packageDocument(entries) {
  const local = [];
  const directory = [];
  let offset = 0;
  let directoryLength = 0;
  for (const [filename, value] of Object.entries(entries)) {
    const path = Buffer.from(filename);
    const data = Buffer.from(value);
    const checksum = crc32(data);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50);
    header.writeUInt16LE(20, 4);
    header.writeUInt32LE(checksum, 14);
    header.writeUInt32LE(data.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(path.length, 26);
    local.push(header, path, data);

    const record = Buffer.alloc(46);
    record.writeUInt32LE(0x02014b50);
    record.writeUInt16LE(20, 4);
    record.writeUInt16LE(20, 6);
    record.writeUInt32LE(checksum, 16);
    record.writeUInt32LE(data.length, 20);
    record.writeUInt32LE(data.length, 24);
    record.writeUInt16LE(path.length, 28);
    record.writeUInt32LE(offset, 42);
    directory.push(record, path);
    offset += header.length + path.length + data.length;
    directoryLength += record.length + path.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(Object.keys(entries).length, 8);
  end.writeUInt16LE(Object.keys(entries).length, 10);
  end.writeUInt32LE(directoryLength, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, ...directory, end]);
}

const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>${name} | ${title}</title>
<style>@page{size:A4;margin:13mm 16mm}body{font:10.4pt/1.26 Arial,sans-serif;color:#111}
h1{font-size:25pt;margin:0 0 4pt}h2{font-size:12pt;margin:10pt 0 3pt;break-after:avoid}
p{margin:0 0 4pt}a{color:inherit}</style><main><h1>${name}</h1><p>${role}</p>
<p>${links.map(([label, url]) => `<a href="${escape(url)}">${escape(label)}</a>`).join(" | ")}</p>
${sections.map(([heading, entries]) => `<h2>${heading}</h2>${entries.map(entry => `<p>${Array.isArray(entry) ? "<strong>" + escape(entry[0]) + "</strong> | " + escape(entry[1]) : escape(entry)}</p>`).join("")}`).join("")}
</main></html>`;

const temp = await mkdtemp(join(tmpdir(), "portfolio-cv-"));
try {
  const input = join(temp, "cv.html");
  await writeFile(input, html);
  const browser = process.env.PORTFOLIO_CV_BROWSER || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
  const pdf = join(assets, tailored ? "resume-allianz.pdf" : "resume.pdf");
  const result = spawnSync(browser, [
    "--headless=new", "--disable-gpu", "--no-first-run", "--no-pdf-header-footer",
    "--user-data-dir=" + join(temp, "edge"), "--print-to-pdf=" + pdf, pathToFileURL(input).href
  ], { encoding: "utf8", windowsHide: true });
  if (result.error || result.status !== 0) throw result.error || new Error(result.stderr);
  if (!tailored) await writeFile(join(assets, "resume.docx"), packageDocument(files));
} finally {
  await rm(temp, { recursive: true, force: true, maxRetries: 3 });
}
