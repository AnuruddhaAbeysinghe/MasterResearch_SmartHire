import os
import subprocess
import sys

# Ensure python-docx is installed
try:
    import docx
except ImportError:
    subprocess.check_call([sys.executable, "-m", "pip", "install", "python-docx"])
    import docx

from docx import Document
from docx.shared import Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH

# Data
employees = [
    {"Name": "Nimesh Perera", "Email": "nimesh.perera92@gmail.com", "Phone": "+94 71 245 6731", "Experience": "Software Engineer at WSO2 (2 years)", "Education": "BSc (Hons) in Software Engineering – NSBM Green University", "Skills": "Java, Spring Boot, React, MySQL, Git", "Role": "Software Engineer"},
    {"Name": "Kavindi Senanayake", "Email": "kavindisena@gmail.com", "Phone": "+94 77 561 2284", "Experience": "Associate Software Engineer at 99X (1.5 years)", "Education": "BSc in Information Technology – University of Moratuwa", "Skills": "Python, Django, REST APIs, PostgreSQL", "Role": "Software Engineer"},
    {"Name": "Tharindu Jayasuriya", "Email": "tharinduj.dev@gmail.com", "Phone": "+94 76 884 1902", "Experience": "Full Stack Developer at Sysco LABS (3 years)", "Education": "BSc in Computer Science – SLIIT", "Skills": "Node.js, Angular, MongoDB, Docker", "Role": "Software Engineer"},
    {"Name": "Dilmi Fernando", "Email": "dilmi.qa@gmail.com", "Phone": "+94 71 993 4210", "Experience": "QA Engineer at Virtusa (2 years)", "Education": "BSc in IT – Informatics Institute of Technology", "Skills": "Selenium, TestNG, Manual Testing, JIRA", "Role": "Quality Assurance Engineer"},
    {"Name": "Rukshan Maduranga", "Email": "rukshan.maduranga@gmail.com", "Phone": "+94 75 118 5642", "Experience": "Software QA Analyst at CodeGen (1 year)", "Education": "BSc in Software Engineering – General Sir John Kotelawala Defence University", "Skills": "Automation Testing, Cypress, API Testing", "Role": "Quality Assurance Engineer"},
    {"Name": "Shenali Wickramasinghe", "Email": "shenaliwick.qa@gmail.com", "Phone": "+94 77 662 9081", "Experience": "QA Associate at IFS (2.5 years)", "Education": "BSc in Computing – University of Colombo School of Computing", "Skills": "Regression Testing, Load Testing, SQL", "Role": "Quality Assurance Engineer"},
    {"Name": "Chamod Silva", "Email": "chamodsilva.net@gmail.com", "Phone": "+94 71 458 7743", "Experience": "Network Engineer at Dialog Axiata (4 years)", "Education": "BEng in Network Engineering – University of Kelaniya", "Skills": "Cisco Routing, Switching, Firewall Management", "Role": "Network Engineer"},
    {"Name": "Isuru Hettiarachchi", "Email": "isuru.hetti@gmail.com", "Phone": "+94 76 225 1988", "Experience": "IT Network Executive at Sri Lanka Telecom (2 years)", "Education": "Higher Diploma in Networking – ESOFT Metro Campus", "Skills": "CCNA, LAN/WAN, Network Security", "Role": "Network Engineer"},
    {"Name": "Piumi Ranasinghe", "Email": "piumir.design@gmail.com", "Phone": "+94 77 902 1135", "Experience": "Junior Fashion Designer at Hameedia (2 years)", "Education": "Diploma in Fashion Design – Academy of Design", "Skills": "Adobe Illustrator, Textile Design, Styling", "Role": "Fashion Designer"},
    {"Name": "Maleesha Karunaratne", "Email": "maleeshafashion@gmail.com", "Phone": "+94 71 770 4421", "Experience": "Fashion Coordinator at MAS Holdings (3 years)", "Education": "BA in Fashion Design – Raffles Design Institute", "Skills": "Garment Construction, Fashion Sketching, Trend Analysis", "Role": "Fashion Designer"}
]

# Create Directory
os.makedirs("Resume", exist_ok=True)

# Format generators
def format_1(doc, emp):
    # Minimalist
    doc.add_heading(emp["Name"], 0)
    doc.add_paragraph(f'{emp["Role"]} | {emp["Email"]} | {emp["Phone"]}').alignment = WD_ALIGN_PARAGRAPH.CENTER
    doc.add_heading('Experience', level=1)
    doc.add_paragraph(emp["Experience"])
    doc.add_heading('Education', level=1)
    doc.add_paragraph(emp["Education"])
    doc.add_heading('Skills', level=1)
    doc.add_paragraph(emp["Skills"])

def format_2(doc, emp):
    # Professional Left Align
    h = doc.add_heading(emp["Name"], level=1)
    h.alignment = WD_ALIGN_PARAGRAPH.LEFT
    doc.add_paragraph(emp["Email"])
    doc.add_paragraph(emp["Phone"])
    doc.add_heading('Summary', level=2)
    doc.add_paragraph(f'Dedicated {emp["Role"]} with experience in {emp["Skills"]}.')
    doc.add_heading('Work Experience', level=2)
    doc.add_paragraph(f'• {emp["Experience"]}')
    doc.add_heading('Education', level=2)
    doc.add_paragraph(f'• {emp["Education"]}')
    doc.add_heading('Core Competencies', level=2)
    doc.add_paragraph(emp["Skills"])

def format_3(doc, emp):
    # Centered Header, Bullet Points
    doc.add_heading(emp["Name"].upper(), 0).alignment = WD_ALIGN_PARAGRAPH.CENTER
    p = doc.add_paragraph()
    p.add_run(f'Email: {emp["Email"]} | Phone: {emp["Phone"]}').bold = True
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    doc.add_heading('EXPERIENCE', level=1)
    doc.add_paragraph(emp["Experience"], style='List Bullet')
    
    doc.add_heading('EDUCATION', level=1)
    doc.add_paragraph(emp["Education"], style='List Bullet')
    
    doc.add_heading('SKILLS', level=1)
    for skill in emp["Skills"].split(','):
        doc.add_paragraph(skill.strip(), style='List Bullet')

def format_4(doc, emp):
    # Title separated
    doc.add_heading(emp["Name"], 0)
    doc.add_paragraph(emp["Role"]).bold = True
    
    doc.add_paragraph(f'Contact: {emp["Email"]} | {emp["Phone"]}')
    
    table = doc.add_table(rows=1, cols=2)
    hdr_cells = table.rows[0].cells
    hdr_cells[0].text = 'EXPERIENCE'
    hdr_cells[1].text = emp["Experience"]
    
    row_cells = table.add_row().cells
    row_cells[0].text = 'EDUCATION'
    row_cells[1].text = emp["Education"]
    
    row_cells = table.add_row().cells
    row_cells[0].text = 'SKILLS'
    row_cells[1].text = emp["Skills"]

def format_5(doc, emp):
    # Simple Block
    doc.add_paragraph(emp["Name"], style='Title')
    doc.add_paragraph(f'{emp["Role"]}\n{emp["Email"]}\n{emp["Phone"]}')
    
    doc.add_heading('Professional Experience', level=1)
    doc.add_paragraph(emp["Experience"])
    doc.add_heading('Academic Background', level=1)
    doc.add_paragraph(emp["Education"])
    doc.add_heading('Technical Skills', level=1)
    doc.add_paragraph(emp["Skills"])

def format_6(doc, emp):
    # All Caps Headers
    doc.add_heading(emp["Name"].upper(), 0)
    doc.add_paragraph(f'{emp["Phone"]}  •  {emp["Email"]}')
    
    doc.add_heading('CAREER HISTORY', level=1)
    doc.add_paragraph(emp["Experience"])
    
    doc.add_heading('ACADEMICS', level=1)
    doc.add_paragraph(emp["Education"])
    
    doc.add_heading('EXPERTISE', level=1)
    doc.add_paragraph(emp["Skills"])

def format_7(doc, emp):
    # Right Aligned Contact
    p = doc.add_paragraph()
    p.add_run(emp["Name"]).bold = True
    p.add_run(f'\n{emp["Role"]}')
    
    p2 = doc.add_paragraph(f'{emp["Email"]}\n{emp["Phone"]}')
    p2.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    
    doc.add_heading('Work Experience', level=2)
    doc.add_paragraph(emp["Experience"])
    
    doc.add_heading('Education', level=2)
    doc.add_paragraph(emp["Education"])
    
    doc.add_heading('Skills', level=2)
    doc.add_paragraph(emp["Skills"])

def format_8(doc, emp):
    # Emphasized Skills
    doc.add_heading(emp["Name"], 1).alignment = WD_ALIGN_PARAGRAPH.CENTER
    doc.add_paragraph(f'{emp["Email"]} | {emp["Phone"]}').alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    doc.add_heading('Key Skills', level=2)
    p = doc.add_paragraph()
    p.add_run(emp["Skills"]).bold = True
    
    doc.add_heading('Experience', level=2)
    doc.add_paragraph(emp["Experience"])
    
    doc.add_heading('Education', level=2)
    doc.add_paragraph(emp["Education"])

def format_9(doc, emp):
    # Verbose Text
    doc.add_heading(emp["Name"], 0)
    doc.add_paragraph(f'I am a {emp["Role"]} reachable at {emp["Email"]} or {emp["Phone"]}.')
    
    doc.add_heading('Experience', level=1)
    doc.add_paragraph(f'My most recent experience is: {emp["Experience"]}.')
    
    doc.add_heading('Education', level=1)
    doc.add_paragraph(f'I have completed the following education: {emp["Education"]}.')
    
    doc.add_heading('Skills', level=1)
    doc.add_paragraph(f'I am proficient in the following skills: {emp["Skills"]}.')

def format_10(doc, emp):
    # Data Table Style
    doc.add_heading(emp["Name"], 0)
    
    table = doc.add_table(rows=4, cols=2)
    table.style = 'Table Grid'
    
    table.rows[0].cells[0].text = 'Contact'
    table.rows[0].cells[1].text = f'{emp["Email"]}\n{emp["Phone"]}'
    
    table.rows[1].cells[0].text = 'Experience'
    table.rows[1].cells[1].text = emp["Experience"]
    
    table.rows[2].cells[0].text = 'Education'
    table.rows[2].cells[1].text = emp["Education"]
    
    table.rows[3].cells[0].text = 'Skills'
    table.rows[3].cells[1].text = emp["Skills"]

formats = [format_1, format_2, format_3, format_4, format_5, format_6, format_7, format_8, format_9, format_10]

for i, emp in enumerate(employees):
    doc = Document()
    formats[i](doc, emp)
    filename = f'Resume/{emp["Name"].replace(" ", "_")}_Resume.docx'
    doc.save(filename)
    print(f'Generated {filename}')

