"""Build the verified, public-facing CV. Run after installing reportlab."""
from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate

OUTPUT = Path(__file__).resolve().parents[1] / "assets" / "resume.pdf"
NAVY = colors.HexColor("#223b59")
styles = {
    "name": ParagraphStyle("Name", fontName="Helvetica-Bold", fontSize=26, leading=29, textColor=NAVY),
    "detail": ParagraphStyle("Detail", fontSize=10, leading=15, spaceAfter=4),
    "heading": ParagraphStyle("Heading", fontName="Helvetica-Bold", fontSize=11, leading=15, textColor=NAVY, spaceBefore=13, spaceAfter=5),
    "item": ParagraphStyle("Item", fontName="Helvetica-Bold", fontSize=10, leading=14, spaceBefore=4),
}
story = []

def add(style, text):
    story.append(Paragraph(text, styles[style]))

add("name", "Lokesh Gajendran")
add("detail", "Data Analyst | Business Intelligence | Dublin, Ireland")
add("detail", '<link href="mailto:lokesh.gajendran28@gmail.com" color="#223b59">lokesh.gajendran28@gmail.com</link> &nbsp;|&nbsp; <link href="https://www.linkedin.com/in/lokesh-gajendran/" color="#223b59">LinkedIn</link> &nbsp;|&nbsp; <link href="https://github.com/lokeshgajendran28-ship-it" color="#223b59">GitHub</link>')
add("heading", "PROFILE")
add("detail", "Data analytics professional with experience in business reporting, SQL databases and enterprise IT operations. My background in database and production support informs how I approach reporting, analysis and data visualisation.")
add("heading", "EXPERIENCE")
add("item", "DLK Software Solution | Data Analyst Intern")
add("detail", "June 2024 - June 2025")
add("item", "Infosys Limited | Senior Systems Associate")
add("detail", "December 2021 - April 2024")
add("detail", "Supported enterprise production and cloud operations. Monitored SQL Server databases and assisted with troubleshooting, query optimisation and backup validation. Managed incident, problem and change workflows in ServiceNow and supported AWS storage and migration work.")
add("heading", "EDUCATION")
add("item", "MSc Data Analytics | Dublin Business School, Ireland")
add("detail", "2025 - 2026")
add("item", "BSc Computer Science | D.R.B.C.C.C. Hindu College, India")
add("detail", "2018 - 2021")
add("heading", "SELECTED PROJECTS")
add("detail", "<b>Electric Vehicle Adoption Analysis.</b> Explore Washington State registration history, the mix of battery electric and plug-in hybrid vehicles, and county-level patterns.")
add("detail", "<b>Explainable ML for Anemia Classification.</b> Compared classification methods using NHANES records and used SHAP to examine feature contributions.")
add("detail", "<b>BBL First-Innings Score Prediction.</b> Engineered match and venue features and used historical Big Bash League data to train and cross-validate score prediction models.")
add("heading", "TECHNICAL SKILLS")
add("detail", "SQL, SQL Server, Python, Power BI, Tableau, Excel, Pandas, NumPy, Scikit-learn, Azure, AWS, ServiceNow and Jira.")

SimpleDocTemplate(str(OUTPUT), title="Lokesh Gajendran - CV", author="Lokesh Gajendran", pagesize=(210*mm, 297*mm), leftMargin=19*mm, rightMargin=19*mm, topMargin=17*mm, bottomMargin=17*mm).build(story)
