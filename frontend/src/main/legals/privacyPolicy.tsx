import { Box, Typography, type Theme } from "@mui/material";

// The text comes from a generator as raw HTML, so it is styled here instead of rewritten.
const legalTextSx = (theme: Theme) => ({
    wordBreak: 'break-word',
    // Keeps anchor targets clear of the sticky app bar.
    '& h2': { ...theme.typography.h6, mt: 5, mb: 1, scrollMarginTop: theme.spacing(10) },
    '& h3': { ...theme.typography.subtitle1, fontWeight: 600, mt: 3, mb: 1 },
    '& a': { color: theme.palette.primary.main },
    '& ul': { pl: 3 },
});

const PrivacyPolicy = () => {

    return (
        <Box sx={legalTextSx}>
            <Typography variant="h4" component="h1" gutterBottom>Datenschutzerklärung</Typography>
            <h2 id="m716">Präambel</h2>
            <p>Mit der folgenden Datenschutzerklärung möchten wir Sie darüber aufklären, welche Arten Ihrer personenbezogenen Daten (nachfolgend auch kurz als "Daten" bezeichnet) wir zu welchen Zwecken und in welchem Umfang verarbeiten. Die Datenschutzerklärung gilt für unsere Website shareframe.de, die daraus installierbare Web-App und die mit ShareFrame verbundenen digitalen Bilderrahmen (nachfolgend zusammenfassend bezeichnet als "Onlineangebot").</p>
            <p>ShareFrame ist ein privat betriebenes, nicht kommerzielles Angebot. Konten werden nur auf Einladung angelegt.</p>
            <p>Die verwendeten Begriffe sind nicht geschlechtsspezifisch.</p>

            <p>Stand: 27. Dezember 2026</p>
            <h2>Inhaltsübersicht</h2>
            <ul>
                <li><a href="#m716">Präambel</a></li>
                <li><a href="#m3">Verantwortlicher</a></li>
                <li><a href="#mOverview">Übersicht der Verarbeitungen</a></li>
                <li><a href="#m2427">Maßgebliche Rechtsgrundlagen</a></li>
                <li><a href="#m27">Sicherheitsmaßnahmen</a></li>
                <li><a href="#m12">Allgemeine Informationen zur Datenspeicherung und Löschung</a></li>
                <li><a href="#m10">Rechte der betroffenen Personen</a></li>
                <li><a href="#m225">Bereitstellung des Onlineangebots und Webhosting</a></li>
                <li><a href="#mSecurityLogs">Sicherheitsprotokolle und Anmeldebenachrichtigungen</a></li>
                <li><a href="#mBackups">Datensicherung</a></li>
                <li><a href="#m134">Cookies und lokale Speicherung</a></li>
                <li><a href="#m367">Nutzerkonto</a></li>
                <li><a href="#mPhotos">Fotos teilen</a></li>
                <li><a href="#mFrames">Bilderrahmen</a></li>
                <li><a href="#mNotifications">Benachrichtigungen per E-Mail und Push</a></li>
                <li><a href="#m182">Kontaktaufnahme</a></li>
                <li><a href="#m15">Änderung und Aktualisierung</a></li>
                <li><a href="#m42">Begriffsdefinitionen</a></li>
            </ul>
            <h2 id="m3">Verantwortlicher</h2>
            <p>
                Johannes Middelberg<br />
            </p>
            <p>E-Mail-Adresse: <a href="mailto:info@shareframe.de">info@shareframe.de</a></p>


            <h2 id="mOverview">Übersicht der Verarbeitungen</h2>
            <p>Die nachfolgende Übersicht fasst die Arten der verarbeiteten Daten und die Zwecke ihrer Verarbeitung zusammen und verweist auf die betroffenen Personen.</p>
            <h3>Arten der verarbeiteten Daten</h3>
            <ul><li>Bestandsdaten.</li><li>Kontaktdaten.</li><li>Inhaltsdaten.</li><li>Nutzungsdaten.</li><li>Meta-, Kommunikations- und Verfahrensdaten.</li><li>Protokolldaten.</li><li>Gerätedaten der Bilderrahmen.</li></ul>
            <h3>Kategorien betroffener Personen</h3>
            <ul><li>Nutzer.</li><li>Kommunikationspartner.</li><li>Personen, die auf hochgeladenen Fotos zu sehen sind.</li></ul>
            <h3>Zwecke der Verarbeitung</h3>
            <ul><li>Erbringung vertraglicher Leistungen und Erfüllung vertraglicher Pflichten.</li><li>Kommunikation.</li><li>Sicherheitsmaßnahmen.</li><li>Organisations- und Verwaltungsverfahren.</li><li>Bereitstellung unseres Onlineangebotes und Nutzerfreundlichkeit.</li><li>Informationstechnische Infrastruktur.</li></ul>
            <p>Wir setzen keine Webanalyse, kein Tracking und keine Werbung ein und erstellen keine Nutzerprofile.</p>

            <h2 id="m2427">Maßgebliche Rechtsgrundlagen</h2>
            <p><strong>Maßgebliche Rechtsgrundlagen nach der DSGVO: </strong>Im Folgenden erhalten Sie eine Übersicht der Rechtsgrundlagen der DSGVO, auf deren Basis wir personenbezogene Daten verarbeiten. Bitte nehmen Sie zur Kenntnis, dass neben den Regelungen der DSGVO nationale Datenschutzvorgaben in Ihrem bzw. unserem Wohn- oder Sitzland gelten können. Sollten ferner im Einzelfall speziellere Rechtsgrundlagen maßgeblich sein, teilen wir Ihnen diese in der Datenschutzerklärung mit.</p>
            <ul><li><strong>Vertragserfüllung und vorvertragliche Anfragen (Art. 6 Abs. 1 S. 1 lit. b) DSGVO)</strong> - Die Verarbeitung ist für die Erfüllung eines Vertrags, dessen Vertragspartei die betroffene Person ist, oder zur Durchführung vorvertraglicher Maßnahmen erforderlich, die auf Anfrage der betroffenen Person erfolgen.</li><li><strong>Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO)</strong> - die Verarbeitung ist zur Wahrung der berechtigten Interessen des Verantwortlichen oder eines Dritten notwendig, vorausgesetzt, dass die Interessen, Grundrechte und Grundfreiheiten der betroffenen Person, die den Schutz personenbezogener Daten verlangen, nicht überwiegen.</li></ul>
            <p><strong>Nationale Datenschutzregelungen in Deutschland: </strong>Zusätzlich zu den Datenschutzregelungen der DSGVO gelten nationale Regelungen zum Datenschutz in Deutschland. Hierzu gehört insbesondere das Gesetz zum Schutz vor Missbrauch personenbezogener Daten bei der Datenverarbeitung (Bundesdatenschutzgesetz – BDSG). Das BDSG enthält insbesondere Spezialregelungen zum Recht auf Auskunft, zum Recht auf Löschung, zum Widerspruchsrecht, zur Verarbeitung besonderer Kategorien personenbezogener Daten, zur Verarbeitung für andere Zwecke und zur Übermittlung sowie automatisierten Entscheidungsfindung im Einzelfall einschließlich Profiling. Ferner können Landesdatenschutzgesetze der einzelnen Bundesländer zur Anwendung gelangen.</p>

            <h2 id="m27">Sicherheitsmaßnahmen</h2>
            <p>Wir treffen nach Maßgabe der gesetzlichen Vorgaben unter Berücksichtigung des Stands der Technik, der Implementierungskosten und der Art, des Umfangs, der Umstände und der Zwecke der Verarbeitung sowie der unterschiedlichen Eintrittswahrscheinlichkeiten und des Ausmaßes der Bedrohung der Rechte und Freiheiten natürlicher Personen geeignete technische und organisatorische Maßnahmen, um ein dem Risiko angemessenes Schutzniveau zu gewährleisten.</p>
            <p>Zu den Maßnahmen gehören insbesondere die Sicherung der Vertraulichkeit, Integrität und Verfügbarkeit von Daten durch Kontrolle des physischen und elektronischen Zugangs zu den Daten als auch des sie betreffenden Zugriffs, der Eingabe, der Weitergabe, der Sicherung der Verfügbarkeit und ihrer Trennung. Des Weiteren haben wir Verfahren eingerichtet, die eine Wahrnehmung von Betroffenenrechten, die Löschung von Daten und Reaktionen auf die Gefährdung der Daten gewährleisten. Ferner berücksichtigen wir den Schutz personenbezogener Daten bereits bei der Entwicklung bzw. Auswahl von Hardware, Software sowie Verfahren entsprechend dem Prinzip des Datenschutzes, durch Technikgestaltung und durch datenschutzfreundliche Voreinstellungen.</p>
            <p>Sicherung von Online-Verbindungen durch TLS-Verschlüsselung (HTTPS): Daten, die zwischen Ihrem Browser oder einem Bilderrahmen und unserem Server übertragen werden, werden per TLS verschlüsselt übertragen. Sie erkennen eine verschlüsselte Verbindung an "https://" in der Adresszeile Ihres Browsers.</p>

            <h2 id="m12">Allgemeine Informationen zur Datenspeicherung und Löschung</h2>
            <p>Wir löschen personenbezogene Daten, die wir verarbeiten, gemäß den gesetzlichen Bestimmungen, sobald keine weiteren rechtlichen Grundlagen für die Verarbeitung bestehen. Dies betrifft Fälle, in denen der ursprüngliche Verarbeitungszweck entfällt oder die Daten nicht mehr benötigt werden. Ausnahmen von dieser Regelung bestehen, wenn gesetzliche Pflichten oder besondere Interessen eine längere Aufbewahrung der Daten erfordern, etwa zur Rechtsverfolgung oder zum Schutz der Rechte anderer natürlicher oder juristischer Personen.</p>
            <p>Die folgenden Abschnitte enthalten zusätzliche Informationen zur Aufbewahrung und Löschung von Daten, die speziell für bestimmte Verarbeitungsprozesse gelten. Bei mehreren Angaben zur Aufbewahrungsdauer oder Löschungsfristen eines Datums ist stets die längste Frist maßgeblich.</p>
            <p>Daten, die nicht mehr für den ursprünglich vorgesehenen Zweck, sondern aufgrund gesetzlicher Vorgaben oder anderer Gründe aufbewahrt werden, verarbeiten wir ausschließlich zu den Gründen, die ihre Aufbewahrung rechtfertigen.</p>

            <h2 id="m10">Rechte der betroffenen Personen</h2>
            <p>Rechte der betroffenen Personen aus der DSGVO: Ihnen stehen als Betroffene nach der DSGVO verschiedene Rechte zu, die sich insbesondere aus Art. 15 bis 21 DSGVO ergeben:</p>
            <ul><li><strong>Widerspruchsrecht: Sie haben das Recht, aus Gründen, die sich aus Ihrer besonderen Situation ergeben, jederzeit gegen die Verarbeitung der Sie betreffenden personenbezogenen Daten, die aufgrund von Art. 6 Abs. 1 lit. e oder f DSGVO erfolgt, Widerspruch einzulegen; dies gilt auch für ein auf diese Bestimmungen gestütztes Profiling. Werden die Sie betreffenden personenbezogenen Daten verarbeitet, um Direktwerbung zu betreiben, haben Sie das Recht, jederzeit Widerspruch gegen die Verarbeitung der Sie betreffenden personenbezogenen Daten zum Zwecke derartiger Werbung einzulegen; dies gilt auch für das Profiling, soweit es mit solcher Direktwerbung in Verbindung steht.</strong></li><li><strong>Widerrufsrecht bei Einwilligungen:</strong> Sie haben das Recht, erteilte Einwilligungen jederzeit zu widerrufen.</li><li><strong>Auskunftsrecht:</strong> Sie haben das Recht, eine Bestätigung darüber zu verlangen, ob betreffende Daten verarbeitet werden und auf Auskunft über diese Daten sowie auf weitere Informationen und Kopie der Daten entsprechend den gesetzlichen Vorgaben.</li><li><strong>Recht auf Berichtigung:</strong> Sie haben entsprechend den gesetzlichen Vorgaben das Recht, die Vervollständigung der Sie betreffenden Daten oder die Berichtigung der Sie betreffenden unrichtigen Daten zu verlangen.</li><li><strong>Recht auf Löschung und Einschränkung der Verarbeitung:</strong> Sie haben nach Maßgabe der gesetzlichen Vorgaben das Recht, zu verlangen, dass Sie betreffende Daten unverzüglich gelöscht werden, bzw. alternativ nach Maßgabe der gesetzlichen Vorgaben eine Einschränkung der Verarbeitung der Daten zu verlangen.</li><li><strong>Recht auf Datenübertragbarkeit:</strong> Sie haben das Recht, Sie betreffende Daten, die Sie uns bereitgestellt haben, nach Maßgabe der gesetzlichen Vorgaben in einem strukturierten, gängigen und maschinenlesbaren Format zu erhalten oder deren Übermittlung an einen anderen Verantwortlichen zu fordern.</li><li><strong>Beschwerde bei Aufsichtsbehörde:</strong> Sie haben unbeschadet eines anderweitigen verwaltungsrechtlichen oder gerichtlichen Rechtsbehelfs das Recht auf Beschwerde bei einer Aufsichtsbehörde, insbesondere in dem Mitgliedstaat ihres gewöhnlichen Aufenthaltsorts, ihres Arbeitsplatzes oder des Orts des mutmaßlichen Verstoßes, wenn Sie der Ansicht sind, dass die Verarbeitung der Sie betreffenden personenbezogenen Daten gegen die Vorgaben der DSGVO verstößt.</li></ul>
            <p><strong>Bereitstellung der Daten:</strong> Die Angaben für das Nutzerkonto sind für die Nutzung von ShareFrame erforderlich. Ohne sie können wir kein Konto bereitstellen. Alle weiteren Angaben, etwa ein Profilbild, sind freiwillig.</p>
            <p><strong>Automatisierte Entscheidungen:</strong> Eine automatisierte Entscheidungsfindung einschließlich Profiling im Sinne von Art. 22 DSGVO findet nicht statt.</p>

            <h2 id="m225">Bereitstellung des Onlineangebots und Webhosting</h2>
            <p>Wir verarbeiten die Daten der Nutzer, um ihnen unsere Online-Dienste zur Verfügung stellen zu können. Zu diesem Zweck verarbeiten wir die IP-Adresse des Nutzers, die notwendig ist, um die Inhalte und Funktionen unserer Online-Dienste an den Browser oder das Endgerät der Nutzer zu übermitteln.</p>
            <ul>
                <li><strong>Verarbeitete Datenarten:</strong> Meta-, Kommunikations- und Verfahrensdaten (z. B. IP-Adressen, Zeitangaben, Identifikationsnummern). Protokolldaten (z. B. Logfiles betreffend Logins oder den Abruf von Daten oder Zugriffszeiten).</li>
                <li><strong>Betroffene Personen:</strong> Nutzer (z. B. Webseitenbesucher, Nutzer von Onlinediensten).</li>
                <li><strong>Zwecke der Verarbeitung:</strong> Bereitstellung unseres Onlineangebotes und Nutzerfreundlichkeit; Informationstechnische Infrastruktur; Sicherheitsmaßnahmen.</li>
                <li><strong>Aufbewahrung und Löschung:</strong> Siehe die Hinweise zu Logfiles unten.</li>
                <li><strong>Rechtsgrundlagen:</strong> Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO).</li>
            </ul>
            <p><strong>Weitere Hinweise zu Verarbeitungsprozessen, Verfahren und Diensten:</strong></p>
            <ul>
                <li><strong>Erhebung von Zugriffsdaten und Logfiles: </strong>Der Zugriff auf unser Onlineangebot wird in Form von sogenannten "Server-Logfiles" protokolliert. Zu den Serverlogfiles können die Adresse und der Name der abgerufenen Webseiten und Dateien, Datum und Uhrzeit des Abrufs, übertragene Datenmengen, Meldung über erfolgreichen Abruf, Browsertyp nebst Version, das Betriebssystem des Nutzers, Referrer URL (die zuvor besuchte Seite) und die IP-Adresse gehören. Die Serverlogfiles werden zu Sicherheitszwecken eingesetzt, z. B. um eine Überlastung der Server zu vermeiden (insbesondere im Fall von missbräuchlichen Angriffen), und um die Auslastung der Server und ihre Stabilität sicherzustellen; <strong>Rechtsgrundlagen:</strong> Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO). <strong>Löschung von Daten:</strong> Logfiles werden täglich gewechselt und spätestens nach 14 Tagen automatisch gelöscht. Für die Auswertung im Fehler- und Sicherheitsmonitoring werden Logfile-Einträge höchstens 7 Tage vorgehalten. Daten, deren weitere Aufbewahrung zu Beweiszwecken erforderlich ist, sind bis zur endgültigen Klärung des jeweiligen Vorfalls von der Löschung ausgenommen.</li>
                <li><strong>Herkunftsland der Anfrage: </strong>Aus der IP-Adresse ermitteln wir mithilfe einer lokal auf unserem Server gespeicherten Datenbank das Land und gegebenenfalls die Stadt, aus der eine Anfrage ungefähr stammt. Wir nutzen diese Angabe, um Zugriffe aus bestimmten Ländern zum Schutz vor Angriffen zu sperren, und für die Anmeldebenachrichtigungen. Die IP-Adresse wird dafür nicht an Dritte übermittelt; <strong>Rechtsgrundlagen:</strong> Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO).</li>
                <li><strong>Hetzner: </strong>Leistungen auf dem Gebiet der Bereitstellung von informationstechnischer Infrastruktur und verbundenen Dienstleistungen (z. B. Speicherplatz und/oder Rechenkapazitäten); <strong>Dienstanbieter:</strong> Hetzner Online GmbH, Industriestr. 25, 91710 Gunzenhausen, Deutschland; <strong>Serverstandort:</strong> Nürnberg, Deutschland; <strong>Rechtsgrundlagen:</strong> Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO); <strong>Website:</strong> <a href="https://www.hetzner.com" target="_blank" rel="noopener noreferrer">https://www.hetzner.com</a>; <strong>Datenschutzerklärung:</strong> <a href="https://www.hetzner.com/de/rechtliches/datenschutz" target="_blank" rel="noopener noreferrer">https://www.hetzner.com/de/rechtliches/datenschutz</a>. <strong>Auftragsverarbeitungsvertrag:</strong> <a href="https://docs.hetzner.com/de/general/general-terms-and-conditions/data-privacy-faq/" target="_blank" rel="noopener noreferrer">https://docs.hetzner.com/de/general/general-terms-and-conditions/data-privacy-faq/</a>.
                    Wir haben einen Vertrag über Auftragsverarbeitung (AVV) zur Nutzung des oben genannten Dienstes geschlossen. Hierbei handelt es sich um einen datenschutzrechtlich vorgeschriebenen Vertrag, der gewährleistet, dass dieser die personenbezogenen Daten unserer Websitebesucher nur nach unseren Weisungen und unter Einhaltung der DSGVO verarbeitet.</li>
            </ul>

            <h2 id="mSecurityLogs">Sicherheitsprotokolle und Anmeldebenachrichtigungen</h2>
            <p>Zum Schutz der Nutzerkonten protokollieren wir sicherheitsrelevante Vorgänge mit E-Mail-Adresse, IP-Adresse und Zeitpunkt. Dazu gehören erfolgreiche und fehlgeschlagene Anmeldungen, die Änderung von Passwort oder E-Mail-Adresse und die Löschung eines Kontos.</p>
            <p>Nach jeder Anmeldung erhalten Sie eine E-Mail mit Zeitpunkt, IP-Adresse und ungefährem Ort der Anmeldung. Auch über fehlgeschlagene Anmeldeversuche mit Ihrer E-Mail-Adresse informieren wir Sie per E-Mail, höchstens einmal innerhalb eines kurzen Zeitraums. So können Sie fremde Anmeldungen schnell erkennen.</p>
            <ul>
                <li><strong>Verarbeitete Datenarten:</strong> Bestandsdaten (E-Mail-Adresse); Meta-, Kommunikations- und Verfahrensdaten (IP-Adresse, ungefährer Ort, Zeitpunkt); Protokolldaten.</li>
                <li><strong>Betroffene Personen:</strong> Nutzer.</li>
                <li><strong>Zwecke der Verarbeitung:</strong> Sicherheitsmaßnahmen.</li>
                <li><strong>Aufbewahrung und Löschung:</strong> Wie die Logfiles im Abschnitt "Bereitstellung des Onlineangebots und Webhosting".</li>
                <li><strong>Rechtsgrundlagen:</strong> Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO).</li>
            </ul>

            <h2 id="mBackups">Datensicherung</h2>
            <p>Damit bei einem technischen Fehler keine Daten verloren gehen, erstellen wir täglich verschlüsselte Sicherungskopien der Datenbank und der hochgeladenen Fotos. Die Sicherungskopien liegen derzeit auf demselben Server bei Hetzner in Nürnberg. Wir bewahren tägliche Sicherungen eine Woche, wöchentliche Sicherungen einen Monat und monatliche Sicherungen sechs Monate auf. Gelöschte Daten können daher bis zu sechs Monate in Sicherungskopien enthalten bleiben. Sie werden nur zur Wiederherstellung nach einem Fehler verwendet.</p>
            <ul>
                <li><strong>Verarbeitete Datenarten:</strong> Alle in dieser Datenschutzerklärung genannten, auf dem Server gespeicherten Daten.</li>
                <li><strong>Zwecke der Verarbeitung:</strong> Sicherheitsmaßnahmen; Informationstechnische Infrastruktur.</li>
                <li><strong>Rechtsgrundlagen:</strong> Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO).</li>
            </ul>

            <h2 id="m134">Cookies und lokale Speicherung</h2>
            <p>Cookies sind kleine Textdateien bzw. sonstige Speichervermerke, die Informationen auf Endgeräten speichern und aus ihnen auslesen. Wir verwenden ausschließlich Cookies und lokale Speicherungen, die unbedingt erforderlich sind, um Ihnen das ausdrücklich gewünschte Onlineangebot bereitzustellen, etwa um Sie angemeldet zu halten. Dafür ist keine Einwilligung erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG). Cookies von Drittanbietern, Tracking- oder Werbe-Cookies setzen wir nicht ein.</p>
            <ul>
                <li><strong>sf_access</strong> (Cookie): Anmeldung; Speicherdauer 15 Minuten.</li>
                <li><strong>sf_refresh</strong> (Cookie): Verlängert die Anmeldung; Speicherdauer 7 Tage.</li>
                <li><strong>csrftoken</strong> (Cookie): Schutz vor gefälschten Anfragen (CSRF); Speicherdauer 1 Jahr.</li>
                <li><strong>loggedIn, colorTheme</strong> (lokaler Speicher): Anmeldestatus und gewähltes Farbschema merken; bis zur Abmeldung bzw. Änderung.</li>
                <li><strong>error_count</strong> (lokaler Speicher): Verhindert Neuladeschleifen nach einem Fehler; bis zum nächsten erfolgreichen Laden.</li>
                <li><strong>Sitzungsspeicher:</strong> Merkt, ob eine Animation bereits gezeigt wurde; bis zum Schließen des Browsers.</li>
                <li><strong>Zwischenspeicher der Web-App:</strong> Schnelleres Laden und Teilen von Fotos aus anderen Apps; bis zur Abmeldung oder Aktualisierung.</li>
            </ul>
            <p>Im Verwaltungsbereich, den nur wir als Betreiber nutzen, werden zusätzlich ein Sitzungs-Cookie und kurzlebige technische Cookies gesetzt.</p>
            <p>Sie können Cookies und lokale Speicherungen jederzeit in den Einstellungen Ihres Browsers löschen. Danach müssen Sie sich erneut anmelden.</p>
            <ul>
                <li><strong>Verarbeitete Datenarten:</strong> Meta-, Kommunikations- und Verfahrensdaten (z. B. Identifikationsnummern, Zeitangaben).</li>
                <li><strong>Betroffene Personen:</strong> Nutzer.</li>
                <li><strong>Rechtsgrundlagen:</strong> Vertragserfüllung und vorvertragliche Anfragen (Art. 6 Abs. 1 S. 1 lit. b) DSGVO). Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO).</li>
            </ul>

            <h2 id="m367">Nutzerkonto</h2>
            <p>Nutzerkonten werden auf Einladung durch uns angelegt. Für die Aktivierung erhalten Sie eine E-Mail mit einem Bestätigungslink. Konten, die nicht innerhalb von 24 Stunden aktiviert werden, löschen wir automatisch. Wir speichern E-Mail-Adresse, Nutzername, Passwort (nur als verschlüsselter Hashwert), das Datum der Registrierung, Ihre Einstellungen sowie freiwillig ein Profilbild. Nutzer dürfen statt Klarnamen Pseudonyme als Nutzernamen verwenden.</p>
            <p>Die Profile der Nutzer sind nicht öffentlich. Nutzername und Profilbild sind nur für Nutzer sichtbar, mit denen Sie befreundet sind oder die Sie über Ihren Freundescode suchen.</p>
            <p>Sie können Ihr Konto jederzeit in den Einstellungen löschen. Dabei werden Ihre Kontodaten, Fotos und Bilderrahmen-Verknüpfungen gelöscht, vorbehaltlich der Hinweise zu Logfiles und Datensicherung. Bitte sichern Sie Ihre Fotos vor der Löschung, falls Sie sie behalten möchten.</p>
            <ul>
                <li><strong>Verarbeitete Datenarten:</strong> Bestandsdaten (E-Mail-Adresse, Nutzername, Passwort-Hashwert, Profilbild); Nutzungsdaten (z. B. Zeitpunkt der letzten Anmeldung und Nutzung); Protokolldaten.</li>
                <li><strong>Betroffene Personen:</strong> Nutzer.</li>
                <li><strong>Zwecke der Verarbeitung:</strong> Erbringung vertraglicher Leistungen und Erfüllung vertraglicher Pflichten; Sicherheitsmaßnahmen; Organisations- und Verwaltungsverfahren.</li>
                <li><strong>Aufbewahrung und Löschung:</strong> Bis zur Löschung des Kontos.</li>
                <li><strong>Rechtsgrundlagen:</strong> Vertragserfüllung und vorvertragliche Anfragen (Art. 6 Abs. 1 S. 1 lit. b) DSGVO).</li>
            </ul>

            <h2 id="mPhotos">Fotos teilen</h2>
            <p>Sie können Fotos hochladen, mit Texten versehen und an die Bilderrahmen Ihrer Freunde senden, auch zeitversetzt. Beim Hochladen entfernen wir eingebettete Metadaten der Fotos, etwa Kameradaten und Standortangaben (EXIF/XMP).</p>
            <p>Ein gesendetes Foto sehen der Inhaber des Bilderrahmens und alle Personen, die den Bilderrahmen betrachten können. Freundschaften entstehen nur, wenn beide Seiten zustimmen. Über Ihren Freundescode können andere Nutzer Sie finden. Diese Suche können Sie in den Einstellungen abschalten.</p>
            <p>Wenn auf Ihren Fotos andere Personen zu sehen sind, achten Sie bitte darauf, dass diese mit dem Teilen einverstanden sind.</p>
            <ul>
                <li><strong>Verarbeitete Datenarten:</strong> Inhaltsdaten (Fotos, Bildtexte, Empfänger, Anzeigezeitraum); Bestandsdaten (Freundschaften, Freundescode).</li>
                <li><strong>Betroffene Personen:</strong> Nutzer; Personen, die auf Fotos zu sehen sind.</li>
                <li><strong>Zwecke der Verarbeitung:</strong> Erbringung vertraglicher Leistungen und Erfüllung vertraglicher Pflichten.</li>
                <li><strong>Aufbewahrung und Löschung:</strong> Fotos in Ihrer Galerie bleiben gespeichert, bis Sie sie löschen. Beim Hochladen können Sie wählen, dass ein Foto nach einigen Stunden automatisch aus Ihrer Galerie gelöscht wird. Gesendete Fotos werden spätestens 14 Tage nach Ende ihrer Anzeigedauer gelöscht.</li>
                <li><strong>Rechtsgrundlagen:</strong> Vertragserfüllung und vorvertragliche Anfragen (Art. 6 Abs. 1 S. 1 lit. b) DSGVO); für Personen auf Fotos: Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO).</li>
            </ul>

            <h2 id="mFrames">Bilderrahmen</h2>
            <p>Ein Bilderrahmen verbindet sich verschlüsselt mit unserem Server, um Fotos zu empfangen und Updates zu erhalten. Dabei verarbeiten wir Gerätedaten, die wir dem Konto des Inhabers zuordnen.</p>
            <ul>
                <li><strong>Verarbeitete Datenarten:</strong> Gerätedaten (Seriennummern, Softwarestand, IP-Adresse im lokalen Netzwerk, Verbindungs- und Aktualisierungszeitpunkte, technische Zustands- und Fehlermeldungen).</li>
                <li><strong>Betroffene Personen:</strong> Inhaber von Bilderrahmen.</li>
                <li><strong>Zwecke der Verarbeitung:</strong> Erbringung vertraglicher Leistungen und Erfüllung vertraglicher Pflichten; Informationstechnische Infrastruktur; Sicherheitsmaßnahmen.</li>
                <li><strong>Aufbewahrung und Löschung:</strong> Der jeweils letzte Gerätezustand wird überschrieben. Fehlermeldungen werden wie Logfiles behandelt. Technische Zustandsmeldungen bewahren wir nur so lange auf, wie es für Betrieb und Fehlersuche erforderlich ist. Wird der Bilderrahmen vom Konto entfernt oder das Konto gelöscht, heben wir die Zuordnung zu Ihrer Person auf. Die Gerätedaten bleiben dann ohne Personenbezug gespeichert, damit der Bilderrahmen neu eingerichtet werden kann.</li>
                <li><strong>Rechtsgrundlagen:</strong> Vertragserfüllung und vorvertragliche Anfragen (Art. 6 Abs. 1 S. 1 lit. b) DSGVO). Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO).</li>
            </ul>

            <h2 id="mNotifications">Benachrichtigungen per E-Mail und Push</h2>
            <p>Für den Betrieb Ihres Kontos senden wir Ihnen E-Mails, etwa zur Aktivierung, zum Zurücksetzen des Passworts und die Anmeldebenachrichtigungen. Zusätzlich können wir Sie per E-Mail oder Push über neue Funktionen informieren oder an ShareFrame erinnern, wenn Sie es länger nicht genutzt haben. Diese Benachrichtigungen erhalten Sie nur, wenn sie für Ihr Konto eingeschaltet sind. Sie können sie in den Einstellungen jederzeit abschalten. Newsletter oder Werbung versenden wir nicht.</p>
            <p><strong>Push-Benachrichtigungen:</strong> Wenn Sie Push-Benachrichtigungen auf einem Gerät einschalten, fragt Ihr Browser nach Ihrer Erlaubnis. Wir speichern dann die von Ihrem Browser erzeugte Empfangsadresse und die zugehörigen Schlüssel. Die Benachrichtigungen werden über den Push-Dienst des Herstellers Ihres Browsers zugestellt (z. B. Google, Mozilla oder Apple). Der Inhalt ist dabei verschlüsselt. Der Push-Dienst erhält jedoch die Empfangsadresse und technische Verbindungsdaten. Diese Anbieter können ihren Sitz außerhalb der EU haben, insbesondere in den USA. Sie können Push-Benachrichtigungen in den Einstellungen oder in Ihrem Browser jederzeit abschalten.</p>
            <ul>
                <li><strong>Verarbeitete Datenarten:</strong> Kontaktdaten (E-Mail-Adresse); Meta-, Kommunikations- und Verfahrensdaten (Push-Empfangsadresse, Schlüssel, Zeitpunkte); Nutzungsdaten (Zeitpunkt der letzten Nutzung für Erinnerungen).</li>
                <li><strong>Betroffene Personen:</strong> Nutzer.</li>
                <li><strong>Zwecke der Verarbeitung:</strong> Erbringung vertraglicher Leistungen und Erfüllung vertraglicher Pflichten; Kommunikation.</li>
                <li><strong>Aufbewahrung und Löschung:</strong> Push-Empfangsadressen löschen wir, wenn Sie Push abschalten, die Adresse ungültig wird oder Sie Ihr Konto löschen.</li>
                <li><strong>Rechtsgrundlagen:</strong> Vertragserfüllung und vorvertragliche Anfragen (Art. 6 Abs. 1 S. 1 lit. b) DSGVO).</li>
            </ul>
            <p><strong>Weitere Hinweise zu Verarbeitungsprozessen, Verfahren und Diensten:</strong></p>
            <ul>
                <li><strong>IONOS: </strong>Versand und Empfang von E-Mails; <strong>Dienstanbieter:</strong> IONOS SE, Elgendorfer Str. 57, 56410 Montabaur, Deutschland; <strong>Rechtsgrundlagen:</strong> Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO); <strong>Datenschutzerklärung:</strong> <a href="https://www.ionos.de/terms-gtc/terms-privacy" target="_blank" rel="noopener noreferrer">https://www.ionos.de/terms-gtc/terms-privacy</a>. Wir haben mit IONOS einen Vertrag über Auftragsverarbeitung (AVV) geschlossen.</li>
            </ul>

            <h2 id="m182">Kontaktaufnahme</h2>
            <p>Wenn Sie uns per E-Mail oder über das Kontaktformular kontaktieren, verarbeiten wir Ihre Angaben, um Ihre Anfrage zu beantworten. Über das Kontaktformular übermitteln Sie Name, E-Mail-Adresse, Betreff und Nachricht. Die Nachricht wird per E-Mail an uns weitergeleitet und im Postfach bei unserem E-Mail-Anbieter IONOS gespeichert. In ShareFrame selbst wird sie nicht gespeichert.</p>
            <ul>
                <li><strong>Verarbeitete Datenarten:</strong> Kontaktdaten (Name, E-Mail-Adresse); Inhaltsdaten (Betreff, Nachricht); Meta-, Kommunikations- und Verfahrensdaten (z. B. IP-Adresse, Zeitpunkt).</li>
                <li><strong>Betroffene Personen:</strong> Kommunikationspartner.</li>
                <li><strong>Zwecke der Verarbeitung:</strong> Kommunikation; Organisations- und Verwaltungsverfahren.</li>
                <li><strong>Aufbewahrung und Löschung:</strong> Wir löschen Anfragen, sobald sie erledigt sind und keine weitere Kommunikation zu erwarten ist.</li>
                <li><strong>Rechtsgrundlagen:</strong> Berechtigte Interessen (Art. 6 Abs. 1 S. 1 lit. f) DSGVO); Vertragserfüllung und vorvertragliche Anfragen (Art. 6 Abs. 1 S. 1 lit. b) DSGVO).</li>
            </ul>

            <h2 id="m15">Änderung und Aktualisierung</h2>
            <p>Wir bitten Sie, sich regelmäßig über den Inhalt unserer Datenschutzerklärung zu informieren. Wir passen die Datenschutzerklärung an, sobald die Änderungen der von uns durchgeführten Datenverarbeitungen dies erforderlich machen. Wir informieren Sie, sobald durch die Änderungen eine Mitwirkungshandlung Ihrerseits (z. B. Einwilligung) oder eine sonstige individuelle Benachrichtigung erforderlich wird.</p>
            <p>Sofern wir in dieser Datenschutzerklärung Adressen und Kontaktinformationen von Unternehmen und Organisationen angeben, bitten wir zu beachten, dass die Adressen sich über die Zeit ändern können und bitten die Angaben vor Kontaktaufnahme zu prüfen.</p>

            <h2 id="m42">Begriffsdefinitionen</h2>
            <p>In diesem Abschnitt erhalten Sie eine Übersicht über die in dieser Datenschutzerklärung verwendeten Begrifflichkeiten. Soweit die Begrifflichkeiten gesetzlich definiert sind, gelten deren gesetzliche Definitionen. Die nachfolgenden Erläuterungen sollen dagegen vor allem dem Verständnis dienen.</p>
            <ul><li><strong>Bestandsdaten:</strong> Bestandsdaten umfassen wesentliche Informationen, die für die Identifikation und Verwaltung von Vertragspartnern, Benutzerkonten, Profilen und ähnlichen Zuordnungen notwendig sind. Diese Daten können u.a. persönliche und demografische Angaben wie Namen, Kontaktinformationen (Adressen, Telefonnummern, E-Mail-Adressen), Geburtsdaten und spezifische Identifikatoren (Benutzer-IDs) beinhalten. Bestandsdaten bilden die Grundlage für jegliche formelle Interaktion zwischen Personen und Diensten, Einrichtungen oder Systemen, indem sie eine eindeutige Zuordnung und Kommunikation ermöglichen. </li><li><strong>Gerätedaten:</strong> Gerätedaten sind technische Angaben über ein Gerät, etwa Seriennummern, Softwarestand, Netzwerkadressen und Zustandsmeldungen, die für dessen Betrieb und Wartung nötig sind. </li><li><strong>Inhaltsdaten:</strong> Inhaltsdaten umfassen Informationen, die im Zuge der Erstellung, Bearbeitung und Veröffentlichung von Inhalten aller Art generiert werden. Diese Kategorie von Daten kann Texte, Bilder, Videos, Audiodateien und andere multimediale Inhalte einschließen, die auf verschiedenen Plattformen und Medien veröffentlicht werden. Inhaltsdaten sind nicht nur auf den eigentlichen Inhalt beschränkt, sondern beinhalten auch Metadaten, die Informationen über den Inhalt selbst liefern, wie Tags, Beschreibungen, Autoreninformationen und Veröffentlichungsdaten </li><li><strong>Kontaktdaten:</strong> Kontaktdaten sind essentielle Informationen, die die Kommunikation mit Personen oder Organisationen ermöglichen. Sie umfassen u.a. Telefonnummern, postalische Adressen und E-Mail-Adressen, sowie Kommunikationsmittel wie soziale Medien-Handles und Instant-Messaging-Identifikatoren. </li><li><strong>Meta-, Kommunikations- und Verfahrensdaten:</strong> Meta-, Kommunikations- und Verfahrensdaten sind Kategorien, die Informationen über die Art und Weise enthalten, wie Daten verarbeitet, übermittelt und verwaltet werden. Meta-Daten, auch bekannt als Daten über Daten, umfassen Informationen, die den Kontext, die Herkunft und die Struktur anderer Daten beschreiben. Sie können Angaben zur Dateigröße, dem Erstellungsdatum, dem Autor eines Dokuments und den Änderungshistorien beinhalten. Kommunikationsdaten erfassen den Austausch von Informationen zwischen Nutzern über verschiedene Kanäle, wie E-Mail-Verkehr, Anrufprotokolle, Nachrichten in sozialen Netzwerken und Chat-Verläufe, inklusive der beteiligten Personen, Zeitstempel und Übertragungswege. Verfahrensdaten beschreiben die Prozesse und Abläufe innerhalb von Systemen oder Organisationen, einschließlich Workflow-Dokumentationen, Protokolle von Transaktionen und Aktivitäten, sowie Audit-Logs, die zur Nachverfolgung und Überprüfung von Vorgängen verwendet werden. </li><li><strong>Nutzungsdaten:</strong> Nutzungsdaten beziehen sich auf Informationen, die erfassen, wie Nutzer mit digitalen Produkten, Dienstleistungen oder Plattformen interagieren. Diese Daten umfassen eine breite Palette von Informationen, die aufzeigen, wie Nutzer Anwendungen nutzen, welche Funktionen sie bevorzugen, wie lange sie auf bestimmten Seiten verweilen und über welche Pfade sie durch eine Anwendung navigieren. Nutzungsdaten können auch die Häufigkeit der Nutzung, Zeitstempel von Aktivitäten, IP-Adressen, Geräteinformationen und Standortdaten einschließen. </li><li><strong>Personenbezogene Daten:</strong> "Personenbezogene Daten" sind alle Informationen, die sich auf eine identifizierte oder identifizierbare natürliche Person (im Folgenden "betroffene Person") beziehen; als identifizierbar wird eine natürliche Person angesehen, die direkt oder indirekt, insbesondere mittels Zuordnung zu einer Kennung wie einem Namen, zu einer Kennnummer, zu Standortdaten, zu einer Online-Kennung (z. B. Cookie) oder zu einem oder mehreren besonderen Merkmalen identifiziert werden kann, die Ausdruck der physischen, physiologischen, genetischen, psychischen, wirtschaftlichen, kulturellen oder sozialen Identität dieser natürlichen Person sind. </li><li><strong>Protokolldaten:</strong> Protokolldaten sind Informationen über Ereignisse oder Aktivitäten, die in einem System oder Netzwerk protokolliert wurden. Diese Daten enthalten typischerweise Informationen wie Zeitstempel, IP-Adressen, Benutzeraktionen, Fehlermeldungen und andere Details über die Nutzung oder den Betrieb eines Systems. Protokolldaten werden oft zur Analyse von Systemproblemen, zur Sicherheitsüberwachung oder zur Erstellung von Leistungsberichten verwendet. </li><li><strong>Verantwortlicher:</strong> Als "Verantwortlicher" wird die natürliche oder juristische Person, Behörde, Einrichtung oder andere Stelle, die allein oder gemeinsam mit anderen über die Zwecke und Mittel der Verarbeitung von personenbezogenen Daten entscheidet, bezeichnet. </li><li><strong>Verarbeitung:</strong> "Verarbeitung" ist jeder mit oder ohne Hilfe automatisierter Verfahren ausgeführte Vorgang oder jede solche Vorgangsreihe im Zusammenhang mit personenbezogenen Daten. Der Begriff reicht weit und umfasst praktisch jeden Umgang mit Daten, sei es das Erheben, das Auswerten, das Speichern, das Übermitteln oder das Löschen. </li></ul>

            <p><a href="https://datenschutz-generator.de/" title="Rechtstext von Dr. Schwenke - für weitere Informationen bitte anklicken." target="_blank" rel="noopener noreferrer nofollow">Erstellt mit kostenlosem Datenschutz-Generator.de von Dr. Thomas Schwenke</a>
                <br />Vom Websiteinhaber angepasst
            </p>

        </Box>
    );
};

export default PrivacyPolicy;
