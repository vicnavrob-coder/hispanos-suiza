"""
Construye el Swiss Starter Pack y deja el ZIP en descargas/swiss-starter-pack-v1.0.zip.

    python tools/productos/swiss-starter-pack/construir.py

Necesita: Microsoft Edge (para el PDF), python-docx y openpyxl.
Fuentes: ebook/*.html + ebook/estilo.css. Cambia el texto ahí y vuelve a ejecutar.
"""
import os, re, subprocess, tempfile, zipfile, shutil
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, "..", "..", ".."))
SALIDA = os.path.join(RAIZ, "descargas", "swiss-starter-pack-v1.0.zip")
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
ROJO = RGBColor(0xC8, 0x10, 0x2E)

# ─── PDF ──────────────────────────────────────────────────────────────────────
def pdf(destino):
    eb = os.path.join(AQUI, "ebook")
    css = open(os.path.join(eb, "estilo.css"), encoding="utf-8").read()
    partes = [open(os.path.join(eb, f), encoding="utf-8").read() for f in sorted(os.listdir(eb)) if f.endswith(".html")]
    html = f'<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Swiss Starter Pack</title><style>{css}</style></head><body>{"".join(partes)}</body></html>'
    tmp = os.path.join(tempfile.gettempdir(), "swiss-pack-ebook.html")
    open(tmp, "w", encoding="utf-8").write(html)
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", f"--print-to-pdf={destino}", "file:///" + tmp.replace("\\", "/")], check=True, capture_output=True, timeout=180)
    paginas = len(re.findall(rb"/Type\s*/Page[^s]", open(destino, "rb").read()))
    return paginas

# ─── Word ─────────────────────────────────────────────────────────────────────
def doc_base():
    d = Document()
    for s in d.sections:
        s.top_margin = s.bottom_margin = Cm(2); s.left_margin = s.right_margin = Cm(2.3)
    st = d.styles["Normal"]; st.font.name = "Arial"; st.font.size = Pt(10.5)
    return d

def p(d, texto="", negrita=False, tam=None, color=None, alin=None, espacio=4):
    par = d.add_paragraph()
    r = par.add_run(texto); r.bold = negrita
    if tam: r.font.size = Pt(tam)
    if color: r.font.color.rgb = color
    if alin: par.alignment = alin
    par.paragraph_format.space_after = Pt(espacio)
    return par

def titulo(d, texto):
    par = p(d, texto, True, 13, ROJO, espacio=3)
    par.paragraph_format.space_before = Pt(10)

def nota(d, texto):
    p(d, texto, False, 8.5, RGBColor(0x6B, 0x72, 0x80), espacio=10)

def cv(destino, idioma):
    de = idioma == "de"
    d = doc_base()
    nota(d, "Plantilla del Swiss Starter Pack. Sustituye todo lo que está entre [corchetes] y borra esta línea. Añade tu foto arriba a la derecha (Insertar > Imagen)." if de else
         "Modèle du Swiss Starter Pack. Remplace tout ce qui est entre [crochets] et supprime cette ligne. Ajoute ta photo en haut à droite (Insertion > Image).")
    p(d, "Lebenslauf" if de else "Curriculum vitae", True, 22, espacio=2)
    p(d, "[Vorname Nachname]" if de else "[Prénom Nom]", True, 14, ROJO, espacio=10)
    titulo(d, "Persönliche Angaben" if de else "Données personnelles")
    datos = [("Adresse", "[Strasse Nr., PLZ Ort]"), ("Telefon", "[+41 79 123 45 67]"), ("E-Mail", "[vorname.nachname@gmail.com]"),
             ("Geburtsdatum", "[TT.MM.JJJJ]"), ("Nationalität", "[Spanien]"), ("Bewilligung", "[B-Bewilligung / EU-Bürger/in, Bewilligung beantragt]"),
             ("Führerausweis", "[Kat. B]")] if de else [
             ("Adresse", "[Rue n°, NPA Localité]"), ("Téléphone", "[+41 79 123 45 67]"), ("E-mail", "[prenom.nom@gmail.com]"),
             ("Date de naissance", "[JJ.MM.AAAA]"), ("Nationalité", "[espagnole]"), ("Permis", "[permis B / citoyen·ne UE, permis en cours]"),
             ("Permis de conduire", "[cat. B]")]
    t = d.add_table(rows=0, cols=2)
    for k, v in datos:
        c = t.add_row().cells; c[0].text = k; c[1].text = v
        c[0].width = Cm(4.5); c[0].paragraphs[0].runs[0].bold = True
    titulo(d, "Berufserfahrung" if de else "Expérience professionnelle")
    exp = [("[03/2021 – heute]", "[Lagerlogistikerin]", "[Firma AG, Valencia (Spanien)]",
            ["[Warenannahme und Qualitätskontrolle]", "[Kommissionieren mit Handscanner, ca. 300 Positionen pro Schicht]", "[Bewirtschaftung von über 2'000 Artikeln im ERP-System (SAP)]", "[Führen von Gabelstaplern und Hubwagen]"]),
           ("[06/2018 – 02/2021]", "[Lagermitarbeiterin]", "[Firma S.L., Madrid (Spanien)]",
            ["[Verpacken und Versandvorbereitung]", "[Inventur und Bestandskontrolle]"])] if de else [
           ("[03/2021 – aujourd'hui]", "[Chef de partie]", "[Restaurant X, Valence (Espagne)]",
            ["[Responsable de la partie chaude, 120 couverts par service]", "[Commandes de marchandises et gestion des stocks]", "[Application des normes d'hygiène HACCP]"]),
           ("[06/2018 – 02/2021]", "[Commis de cuisine]", "[Hôtel Y, Madrid (Espagne)]",
            ["[Préparation des mises en place]", "[Cuisine de banquets jusqu'à 300 personnes]"])]
    for fecha, puesto, empresa, tareas in exp:
        par = p(d, "", espacio=1); r = par.add_run(fecha + "   "); r.bold = True; r2 = par.add_run(puesto); r2.bold = True
        p(d, empresa, espacio=1)
        for x in tareas:
            d.add_paragraph(x, style="List Bullet").paragraph_format.space_after = Pt(0)
        p(d, "", espacio=2)
    titulo(d, "Ausbildung" if de else "Formation")
    p(d, "[2016 – 2018]   [Técnico en Actividades Logísticas (Berufsausbildung, vergleichbar mit EFZ Logistiker/in)], [Schule, Ort]" if de else
         "[2016 – 2018]   [Technicien en cuisine et gastronomie (formation professionnelle espagnole, comparable au CFC de cuisinier)], [École, lieu]")
    p(d, "[2024]   [Staplerausweis / Kurs Arbeitssicherheit]" if de else "[2024]   [Cours HACCP / premiers secours]")
    titulo(d, "Sprachkenntnisse" if de else "Langues")
    for x in (["Spanisch: Muttersprache", "Deutsch: [B1 (Goethe-Zertifikat, 2026)]", "Englisch: [B2]"] if de else
              ["Espagnol : langue maternelle", "Français : [B1 (DELF, 2026)]", "Anglais : [B2]"]):
        d.add_paragraph(x, style="List Bullet").paragraph_format.space_after = Pt(0)
    titulo(d, "EDV-Kenntnisse" if de else "Informatique")
    p(d, "[SAP (Lagerverwaltung), MS Office, Handscanner]" if de else "[MS Office, logiciels de caisse et de commandes]")
    titulo(d, "Interessen" if de else "Centres d'intérêt")
    p(d, "[Laufen, Fussball im Verein, Kochen]" if de else "[Randonnée, football en club, pâtisserie]")
    titulo(d, "Referenzen" if de else "Références")
    p(d, "[Name, Funktion, Firma, Telefon] oder: Referenzen auf Anfrage" if de else "[Nom, fonction, entreprise, téléphone] ou : références sur demande")
    d.save(destino)

def carta(destino, cab, asunto, saludo, cuerpo, despedida, nombre_firma, anexos, ayuda):
    d = doc_base()
    nota(d, ayuda)
    for l in cab[0]: p(d, l, espacio=0)
    p(d, "", espacio=8)
    for l in cab[1]: p(d, l, espacio=0)
    p(d, cab[2], alin=WD_ALIGN_PARAGRAPH.RIGHT, espacio=14)
    p(d, asunto, True, espacio=12)
    p(d, saludo, espacio=10)
    for parr in cuerpo: p(d, parr, espacio=8)
    p(d, despedida, espacio=26)
    p(d, nombre_firma, espacio=14)
    p(d, anexos, tam=9)
    d.save(destino)

def cartas(carpeta):
    rem = ["[Vorname Nachname]", "[Strasse Nr.]", "[PLZ Ort]", "[Telefon]", "[E-Mail]"]
    carta(os.path.join(carpeta, "Carta_motivacion_DE_con_experiencia.docx"),
          (rem, ["[Firma AG]", "[Frau Vorname Nachname]", "[Strasse Nr.]", "[PLZ Ort]"], "[Ort], [12. Januar 2027]"),
          "Bewerbung als [Lagermitarbeiterin] – Ihr Inserat auf [jobs.ch] vom [Datum]",
          "Sehr geehrte Frau [Nachname]",
          ["Mit grossem Interesse habe ich Ihr Inserat für die Stelle als [Lagermitarbeiterin] gelesen. [Firma] ist für mich besonders attraktiv, weil [kurzer, konkreter Grund: z. B. Ihre moderne Logistik und Ihr gutes Arbeitsklima].",
           "In den letzten [fünf] Jahren habe ich bei [Firma] in [Valencia, Spanien] als [Lagerlogistikerin] gearbeitet. Zu meinen Aufgaben gehörten [die Warenannahme und -kontrolle, das Kommissionieren mit Handscanner, die Bewirtschaftung von über 2'000 Artikeln im ERP-System SAP sowie das Führen von Gabelstaplern]. [Dank sorgfältiger Kontrollen konnten wir die Fehlerquote bei den Lieferungen deutlich senken.]",
           "Ich arbeite zuverlässig, exakt und gerne im Team. Meine Deutschkenntnisse ([Niveau B1]) verbessere ich laufend in einem Abendkurs. Als EU-Bürgerin wohne ich bereits in [Ort] und kann die Stelle [ab sofort / ab dem 1. März 2027] antreten.",
           "Über die Einladung zu einem persönlichen Gespräch freue ich mich sehr."],
          "Freundliche Grüsse", "[Unterschrift]\n[Vorname Nachname]", "Beilagen: Lebenslauf, Arbeitszeugnisse, Diplome",
          "Plantilla: carta en alemán para un puesto con experiencia. Cambia lo que está entre [corchetes], adapta el primer párrafo a cada empresa y borra esta línea. En Suiza se escribe «Grüsse» con ss, nunca con ß.")
    carta(os.path.join(carpeta, "Carta_motivacion_DE_agencia_temporal.docx"),
          (rem, ["[Name des Temporärbüros]", "[Strasse Nr.]", "[PLZ Ort]"], "[Ort], [Datum]"),
          "Spontanbewerbung – Temporär- und Festanstellungen im Bereich [Bau / Logistik / Reinigung / Gastronomie]",
          "Sehr geehrte Damen und Herren",
          ["Ich suche eine Stelle im Bereich [Bau] und melde mich bei Ihnen, weil Sie in der Region [Zürich] viele Einsätze in diesem Bereich vermitteln.",
           "Ich habe [acht] Jahre Erfahrung als [Maurer] in [Spanien]. Ich kann [Mauerwerk erstellen, verputzen, Schalungen bauen und Pläne lesen]. Ich besitze [den Führerausweis Kategorie B und einen Staplerausweis] und bin körperlich belastbar.",
           "Ich bin ab sofort verfügbar, auch für kurzfristige Einsätze, Schichtarbeit und Wochenenden. Ich bin EU-Bürger und wohne in [Ort]. Mein Deutsch ist auf Niveau [A2] und ich lerne jeden Tag dazu.",
           "Gerne komme ich persönlich in Ihrem Büro vorbei. Sie erreichen mich jederzeit unter [Telefonnummer]."],
          "Freundliche Grüsse", "[Unterschrift]\n[Vorname Nachname]", "Beilagen: Lebenslauf, Zeugnisse, Ausweise",
          "Plantilla: carta en alemán para agencias temporales (sirve aunque tengas poco alemán). Llévala impresa a la oficina junto con el CV. Borra esta línea.")
    carta(os.path.join(carpeta, "Lettre_motivation_FR.docx"),
          (["[Prénom Nom]", "[Rue n°]", "[NPA Localité]", "[Téléphone]", "[E-mail]"], ["[Restaurant / Entreprise SA]", "[Madame Prénom Nom]", "[Rue n°]", "[NPA Localité]"], "[Lieu], le [12 janvier 2027]"),
          "Candidature au poste de [cuisinier] – annonce [jobup.ch] du [date]",
          "Madame, Monsieur,",
          ["Votre annonce pour un poste de [cuisinier] au sein de [nom de l'établissement] a retenu toute mon attention. [Votre cuisine de saison et l'importance que vous accordez aux produits locaux correspondent exactement à ma façon de travailler.]",
           "Titulaire d'un [diplôme de technicien en cuisine (formation professionnelle espagnole, comparable au CFC de cuisinier)], je dispose de [six] années d'expérience en restauration, dont [trois comme chef de partie dans un restaurant de 120 couverts à Valence]. J'y étais responsable [de la partie chaude, des commandes de marchandises et du respect des normes d'hygiène HACCP].",
           "Je suis une personne fiable, organisée et à l'aise dans le travail en équipe, même sous pression. Mon français est de niveau [B1] et je le perfectionne chaque semaine. En tant que citoyen de l'UE, je peux commencer [dès le 1er mars 2027 / immédiatement].",
           "Je me tiens volontiers à votre disposition pour un entretien ou une journée d'essai."],
          "Je vous prie d'agréer, Madame, Monsieur, mes meilleures salutations.", "[Signature]\n[Prénom Nom]", "Annexes : CV, certificats de travail, diplômes",
          "Plantilla: carta en francés (Romandía). Cambia lo que está entre [corchetes] y borra esta línea.")

EMAILS = [
    ("1. Preguntar por tu candidatura (7–10 días después)",
     "Betreff: Nachfrage zu meiner Bewerbung als [Stelle]\n\nSehr geehrte Frau [Nachname]\n\nAm [Datum] habe ich mich auf die Stelle als [Stelle] beworben. Ich interessiere mich weiterhin sehr für diese Position und möchte mich höflich nach dem Stand des Auswahlverfahrens erkundigen.\n\nFür Fragen stehe ich Ihnen gerne zur Verfügung.\n\nFreundliche Grüsse\n[Vorname Nachname]\n[Telefon]",
     "Objet : Suivi de ma candidature au poste de [poste]\n\nMadame [Nom],\n\nLe [date], je vous ai fait parvenir ma candidature pour le poste de [poste]. Ce poste m'intéresse toujours vivement et je me permets de vous demander où en est le processus de sélection.\n\nJe reste à votre disposition pour tout renseignement complémentaire.\n\nMeilleures salutations\n[Prénom Nom]\n[Téléphone]",
     "Asunto: Consulta sobre mi candidatura como [puesto]. El [fecha] envié mi candidatura para el puesto de [puesto]. Sigo muy interesado/a y quería preguntar amablemente en qué punto está el proceso de selección. Quedo a su disposición para cualquier pregunta. Un saludo."),
    ("2. Agradecer la entrevista (el mismo día)",
     "Betreff: Vielen Dank für das Gespräch\n\nSehr geehrter Herr [Nachname]\n\nVielen Dank für das angenehme Gespräch von heute und die Zeit, die Sie sich für mich genommen haben. Die Aufgaben als [Stelle] und Ihr Team haben mich sehr überzeugt, und ich bin weiterhin sehr motiviert, bei [Firma] zu arbeiten.\n\nIch freue mich auf Ihre Rückmeldung.\n\nFreundliche Grüsse\n[Vorname Nachname]",
     "Objet : Merci pour notre entretien\n\nMonsieur [Nom],\n\nJe vous remercie pour l'entretien agréable d'aujourd'hui et pour le temps que vous m'avez accordé. Le poste de [poste] et votre équipe m'ont beaucoup plu, et je suis très motivé·e à rejoindre [entreprise].\n\nDans l'attente de votre réponse, je vous adresse mes meilleures salutations.\n[Prénom Nom]",
     "Asunto: Gracias por la entrevista. Gracias por la agradable entrevista de hoy y por su tiempo. El puesto y su equipo me han convencido y sigo muy motivado/a para trabajar en [empresa]. Quedo a la espera de su respuesta. Un saludo."),
    ("3. Recordar a la agencia que estás disponible (cada semana)",
     "Betreff: Verfügbarkeit [Vorname Nachname] – [Beruf]\n\nGuten Tag Frau [Nachname]\n\nIch möchte Sie kurz informieren, dass ich weiterhin ab sofort für Einsätze als [Beruf] verfügbar bin, auch kurzfristig und für Schichtarbeit. Seit unserem letzten Kontakt habe ich [z. B. meinen Deutschkurs auf Niveau A2 abgeschlossen].\n\nIch freue mich, von Ihnen zu hören.\n\nFreundliche Grüsse\n[Vorname Nachname]\n[Telefon]",
     "Objet : Disponibilité [Prénom Nom] – [métier]\n\nBonjour Madame [Nom],\n\nJe me permets de vous informer que je reste disponible immédiatement pour des missions de [métier], y compris à court terme et en horaires d'équipe. Depuis notre dernier contact, [j'ai terminé mon cours de français de niveau A2].\n\nAu plaisir de vous lire.\n\nMeilleures salutations\n[Prénom Nom]\n[Téléphone]",
     "Asunto: Disponibilidad. Le informo de que sigo disponible de inmediato para trabajos como [oficio], también con poca antelación y a turnos. Desde nuestro último contacto he [terminado el curso de alemán A2]. Un saludo."),
    ("4. Pedir el certificado de trabajo o su corrección",
     "Betreff: Arbeitszeugnis\n\nSehr geehrte Frau [Nachname]\n\nMein Arbeitsverhältnis bei [Firma] endet am [Datum]. Gestützt auf Art. 330a OR bitte ich Sie, mir ein Vollzeugnis auszustellen.\n\n[Variante Berichtigung: Vielen Dank für das Arbeitszeugnis. Leider entspricht die Formulierung im Abschnitt «[…]» nicht meinen tatsächlichen Leistungen. Ich bitte Sie, diesen Abschnitt wie folgt zu ändern: «[…]».]\n\nVielen Dank im Voraus.\n\nFreundliche Grüsse\n[Vorname Nachname]",
     "Objet : Certificat de travail\n\nMadame [Nom],\n\nMes rapports de travail avec [entreprise] prennent fin le [date]. Conformément à l'art. 330a CO, je vous prie de bien vouloir m'établir un certificat de travail complet.\n\n[Variante correction : Je vous remercie pour le certificat de travail. La formulation du passage « […] » ne correspond malheureusement pas à mes prestations réelles. Je vous prie de la modifier comme suit : « […] ».]\n\nAvec mes remerciements anticipés, je vous adresse mes meilleures salutations.\n[Prénom Nom]",
     "Asunto: Certificado de trabajo. Mi relación laboral termina el [fecha]. Según el art. 330a del Código de Obligaciones, le pido un certificado de trabajo completo. [Variante: el certificado no refleja mi trabajo real en el apartado «…»; le pido que lo cambie así: «…».] Gracias de antemano."),
    ("5. Aceptar una oferta",
     "Betreff: Zusage für die Stelle als [Stelle]\n\nSehr geehrter Herr [Nachname]\n\nVielen Dank für Ihr Angebot. Sehr gerne nehme ich die Stelle als [Stelle] an und bestätige meinen Arbeitsbeginn am [Datum].\n\nDürfte ich Sie bitten, mir den Arbeitsvertrag zuzustellen? Für die Anmeldung bei der Gemeinde benötige ich ein unterschriebenes Exemplar.\n\nIch freue mich sehr auf die Zusammenarbeit.\n\nFreundliche Grüsse\n[Vorname Nachname]",
     "Objet : Acceptation du poste de [poste]\n\nMonsieur [Nom],\n\nJe vous remercie pour votre offre, que j'accepte avec plaisir. Je confirme mon entrée en fonction le [date].\n\nPourriez-vous me faire parvenir le contrat de travail ? J'en ai besoin d'un exemplaire signé pour m'annoncer auprès de la commune.\n\nJe me réjouis de cette collaboration.\n\nMeilleures salutations\n[Prénom Nom]",
     "Asunto: Acepto el puesto. Gracias por su oferta; acepto con mucho gusto el puesto y confirmo que empiezo el [fecha]. ¿Podría enviarme el contrato? Necesito un ejemplar firmado para registrarme en el municipio. Un saludo."),
]

def emails(destino):
    d = doc_base()
    p(d, "Emails listos para copiar", True, 18, espacio=2)
    nota(d, "Swiss Starter Pack. Cada email está en alemán y en francés, con la traducción al español debajo para que sepas qué dices. Cambia lo que está entre [corchetes].")
    for t, de, fr, es in EMAILS:
        titulo(d, t)
        p(d, "Alemán", True, 9.5, espacio=1)
        for l in de.split("\n"): p(d, l, espacio=0)
        p(d, "", espacio=4)
        p(d, "Francés", True, 9.5, espacio=1)
        for l in fr.split("\n"): p(d, l, espacio=0)
        p(d, "", espacio=4)
        p(d, "Qué dice: " + es, tam=9, color=RGBColor(0x37, 0x41, 0x51), espacio=12)
    d.save(destino)

# ─── Excel ────────────────────────────────────────────────────────────────────
def excel(destino):
    wb = Workbook()
    neg = Font(bold=True); tit = Font(bold=True, size=14, color="C8102E")
    ent = PatternFill("solid", fgColor="FFF7E6"); res = PatternFill("solid", fgColor="ECFDF5"); cab = PatternFill("solid", fgColor="0A0A0A")
    blanco = Font(bold=True, color="FFFFFF"); fino = Side(style="thin", color="E8E5E0")
    def caja(c): c.border = Border(top=fino, bottom=fino, left=fino, right=fino)

    ws = wb.active; ws.title = "Sueldo neto"
    ws["A1"] = "Calculadora de sueldo neto aproximado (cifras 2027)"; ws["A1"].font = tit
    ws["A2"] = "Rellena las celdas amarillas. Es una aproximación: la retención de impuestos real depende de la tabla de tu cantón."
    filas = [
        ("Sueldo bruto mensual (CHF)", 5500, "ent"), ("Número de pagas al año (12 o 13)", 13, "ent"), ("Edad", 30, "ent"),
        ("Seguro accidentes no laborales NBU (%)", 0.012, "entp"), ("Seguro enfermedad KTG (%)", 0.005, "entp"),
        ("Retención de impuestos estimada (% del bruto)", 0.08, "entp"),
        (None, None, None),
        ("Sueldo bruto anual", "=B4*B5", "res"),
        ("AHV/IV/EO 5,3 %", "=B11*5.3%", "res"), ("Paro ALV 1,1 % (hasta 148.200 CHF)", "=MIN(B11,148200)*1.1%", "res"),
        ("NBU", "=B11*B7", "res"), ("KTG", "=B11*B8", "res"),
        ("Salario coordinado BVG", "=IF(OR(B11<23040,B6<18),0,MAX(MIN(B11,92160)-26880,3840))", "res"),
        ("Pensionskasse (tu mitad del ahorro + riesgo aprox.)", "=B16*(IF(B6<25,0,IF(B6<35,7%,IF(B6<45,10%,IF(B6<55,15%,18%))))+2%)/2", "res"),
        ("Retención de impuestos", "=B11*B9", "res"),
        ("Total deducciones al año", "=SUM(B12:B15)+B17+B18", "res"),
        ("NETO AL AÑO", "=B11-B19", "tot"), ("Neto por paga", "=B20/B5", "tot"), ("Neto medio al mes (anual / 12)", "=B20/12", "tot"),
    ]
    for i, (k, v, tipo) in enumerate(filas, start=4):
        if k is None: continue
        ws.cell(i, 1, k); c = ws.cell(i, 2, v); caja(c)
        if tipo in ("ent", "entp"): c.fill = ent
        else: c.fill = res
        c.number_format = "0.0%" if tipo == "entp" else "#,##0"
        if tipo == "tot": ws.cell(i, 1).font = neg; c.font = neg
    ws["A24"] = "Retención orientativa para una persona soltera sin hijos en Zúrich: 4.000 CHF ≈ 5 %, 5.500 ≈ 8 %, 7.000 ≈ 11 %, 9.000 ≈ 13 %. Para tu cifra exacta: hispanosensuiza.ch/herramientas/salario-neto"
    ws["A25"] = "Pensionskasse: crédito de ahorro según edad (7/10/15/18 %) + 2 % aprox. de riesgo, a medias con la empresa. Tu caja puede aplicar otros porcentajes."
    ws.column_dimensions["A"].width = 52; ws.column_dimensions["B"].width = 16

    ws2 = wb.create_sheet("Presupuesto")
    ws2["A1"] = "Presupuesto mensual (edita las cifras amarillas)"; ws2["A1"].font = tit
    ws2["A2"] = "Valores de ejemplo para una persona sola en Zúrich. Cámbialos por los tuyos."
    gastos = [("Alquiler (con gastos)", 1800), ("Seguro médico", 430), ("Comida y supermercado", 600), ("Transporte", 110), ("Móvil e internet", 70),
              ("Serafe (radio/TV) prorrateado", 28), ("Seguro RC y hogar prorrateado", 15), ("Ropa y hogar", 120), ("Ocio y restaurantes", 250),
              ("Pilar 3a (ahorro con ventaja fiscal)", 300), ("Envíos a la familia", 0), ("Imprevistos y ahorro", 300)]
    ws2.cell(4, 1, "Neto medio al mes (de la hoja Sueldo neto)").font = neg
    c = ws2.cell(4, 2, "='Sueldo neto'!B22"); c.number_format = "#,##0"; c.fill = res
    for i, (k, v) in enumerate(gastos, start=6):
        ws2.cell(i, 1, k); c = ws2.cell(i, 2, v); c.fill = ent; c.number_format = "#,##0"; caja(c)
    fin = 6 + len(gastos)
    ws2.cell(fin + 1, 1, "Total gastos").font = neg; c = ws2.cell(fin + 1, 2, f"=SUM(B6:B{fin-1})"); c.number_format = "#,##0"; c.font = neg
    ws2.cell(fin + 2, 1, "Te sobra (o te falta) cada mes").font = neg; c = ws2.cell(fin + 2, 2, f"=B4-B{fin+1}"); c.number_format = "#,##0"; c.font = neg; c.fill = res
    ws2.column_dimensions["A"].width = 46; ws2.column_dimensions["B"].width = 14

    ws3 = wb.create_sheet("Candidaturas")
    cols = ["Fecha", "Empresa", "Puesto", "Canal (portal, agencia, espontánea)", "Persona de contacto", "Estado", "Próximo paso", "Fecha próximo paso"]
    for j, h in enumerate(cols, start=1):
        c = ws3.cell(1, j, h); c.font = blanco; c.fill = cab
        ws3.column_dimensions[c.column_letter].width = 22
    dv = DataValidation(type="list", formula1='"Enviada,Seguimiento enviado,Entrevista,Día de prueba,Oferta,Rechazada,Sin respuesta"', allow_blank=True)
    ws3.add_data_validation(dv); dv.add("F2:F300")

    ws4 = wb.create_sheet("Checklist mudanza")
    ws4["A1"] = "Checklist de mudanza"; ws4["A1"].font = tit
    items = [("Antes de salir", ["Pasaporte o DNI en vigor", "Títulos traducidos (y apostillados si hace falta)", "Cartas de recomendación de tus empresas", "Antecedentes penales", "Documentos de familia apostillados", "Formulario U1 (paro)", "Tarjeta sanitaria europea", "Recetas e informes médicos traducidos", "Carné de conducir", "Ahorro de 6.000–10.000 CHF", "Dossier de candidatura en alemán/francés", "Bajas de contratos y redirección del correo"]),
             ("Semanas 1–2", ["Tarjeta SIM suiza", "Registro en el municipio (máx. 14 días)", "Cuenta bancaria", "Abono de transporte / medio billete", "Registro consular", "Inscripción en agencias temporales"]),
             ("Semanas 3–8", ["Seguro médico básico (máx. 3 meses)", "Extracto del registro de deudas", "Seguro de responsabilidad civil y hogar", "Revisar la primera nómina", "Curso de idioma", "Guardar número AHV y contrato"]),
             ("Meses 2–3", ["Pedir reducción de prima del seguro", "Abrir pilar 3a", "Feedback a mitad del periodo de prueba", "Comprobar tabla de retención de impuestos", "Canje del carné (antes de 12 meses)", "Crear red de contactos"])]
    f = 3
    for fase, lista in items:
        c = ws4.cell(f, 1, fase); c.font = blanco; c.fill = cab; ws4.cell(f, 2, "Hecho").font = blanco; ws4.cell(f, 2).fill = cab; f += 1
        for it in lista:
            ws4.cell(f, 1, it); ws4.cell(f, 2, "☐").alignment = Alignment(horizontal="center"); f += 1
        f += 1
    ws4.column_dimensions["A"].width = 52; ws4.column_dimensions["B"].width = 10
    wb.save(destino)

LEEME = """SWISS STARTER PACK – Edición 2027 – HispanosEnSuiza
=====================================================

Contenido
---------
01_Guia_Trabajar_en_Suiza.pdf          La guía completa (18 capítulos)
02_Plantillas/CV_Lebenslauf_DE.docx     CV en formato suizo, en alemán
02_Plantillas/CV_FR.docx                CV en formato suizo, en francés
02_Plantillas/Carta_motivacion_DE_con_experiencia.docx
02_Plantillas/Carta_motivacion_DE_agencia_temporal.docx
02_Plantillas/Lettre_motivation_FR.docx
02_Plantillas/Emails_seguimiento_DE_FR.docx   5 emails en alemán y francés con traducción
03_Calculadora_Sueldo_y_Presupuesto.xlsx  Sueldo neto aproximado, presupuesto,
                                          seguimiento de candidaturas y checklist

Las plantillas se abren con Word, LibreOffice, Pages o Google Docs.
La calculadora funciona con Excel, LibreOffice Calc, Numbers o Google Sheets.

Herramientas online gratuitas: https://hispanosensuiza.ch/herramientas
Dudas: hispanosensuiza@gmail.com

Uso personal. Prohibida la redistribución o reventa.
"""

def main():
    tmp = tempfile.mkdtemp()
    os.makedirs(os.path.join(tmp, "02_Plantillas"))
    paginas = pdf(os.path.join(tmp, "01_Guia_Trabajar_en_Suiza.pdf"))
    cv(os.path.join(tmp, "02_Plantillas", "CV_Lebenslauf_DE.docx"), "de")
    cv(os.path.join(tmp, "02_Plantillas", "CV_FR.docx"), "fr")
    cartas(os.path.join(tmp, "02_Plantillas"))
    emails(os.path.join(tmp, "02_Plantillas", "Emails_seguimiento_DE_FR.docx"))
    excel(os.path.join(tmp, "03_Calculadora_Sueldo_y_Presupuesto.xlsx"))
    open(os.path.join(tmp, "LEEME.txt"), "w", encoding="utf-8").write(LEEME)
    os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
    with zipfile.ZipFile(SALIDA, "w", zipfile.ZIP_DEFLATED) as z:
        for base, _, archivos in os.walk(tmp):
            for a in archivos:
                ruta = os.path.join(base, a)
                z.write(ruta, os.path.join("Swiss-Starter-Pack-2027", os.path.relpath(ruta, tmp)))
    print(f"PDF: {paginas} páginas")
    print(f"ZIP: {SALIDA} ({os.path.getsize(SALIDA)//1024} KB)")
    print("Archivos:", ", ".join(sorted(os.path.relpath(os.path.join(b, a), tmp) for b, _, fs in os.walk(tmp) for a in fs)))
    shutil.copy(os.path.join(tmp, "01_Guia_Trabajar_en_Suiza.pdf"), os.path.join(tempfile.gettempdir(), "swiss-pack-guia.pdf"))

if __name__ == "__main__":
    main()
