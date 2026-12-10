# Lokesh Gajendran portfolio

This static site uses HTML, CSS and JavaScript. From the Portfolio folder, start an HTTP preview:

    python -m http.server 8000

Visit http://localhost:8000. Press Ctrl+C to stop the server. HTTP is required for JavaScript modules and local data requests. No build step, chart CDN or database is required.

## Update the site

- Edit **index.html** to update the profile, contact details, experience, education, skills or expandable case studies. Skill filter buttons match the data-skill-group attributes in the skills list.
- Replace **assets/profile.jpg** with the portrait, **assets/resume.pdf** with the public CV, and **assets/lg.svg** to change the monogram and favicon.
- Edit **styles.css** for the portfolio and **projects/lab.css** for the report. **script.js** handles site navigation, theme and contact. **projects/lab.mjs** takes care of dashboard loading, filters, charts and the full-screen dialog.
- Edit **projects/config.mjs** to change source URLs, filter definitions or methodology. The functions in **projects/models.mjs** calculate metrics and chart series from data passed to them. Change both the models and the documentation if the metric definitions change.
- **datasets/** contains small, static JSON extracts for the web reports and matching CSVs for download. See **datasets/README.md** for source, field definitions and transformation notes.

## Refresh public data

Install Python and curl. For the retail workbook, install openpyxl with `python -m pip install openpyxl`. From the Portfolio folder:

    python projects/refresh_datasets.py

Pass `ev`, `retail`, `insurance` or `service` after the script name to refresh one source. The raw files are read for transformation and are not shipped with the site. Review any upstream format or category changes, confirm the totals, update the dated case-study findings in index.html if they change, and commit both formats together. The refresh date differs from the original observation dates.

## Content to review

- The previous EV project's Tableau workbook, project extract and dashboard image were unavailable in this folder. The report uses official public Washington State datasets.
- The anemia and BBL portfolio case studies are marked **in development**. Exact data references, analysis files, visuals and reproducibility details are pending. Add individual GitHub links once matching project repositories are available.
- The insurance file lacks claim dates and claim-type labels. The dashboard uses claim amount bands, vehicle groups and regions.
The public CV uses the corrected employment dates and includes only the approved professional contact links. To rebuild it, install reportlab and run python projects/build_cv.py.

## GitHub Pages

Commit the folder contents to your repository. Under **Settings → Pages**, choose **Deploy from a branch**, select your branch and **/ (root)**, then save. All local paths are relative to support a repository subpath.
