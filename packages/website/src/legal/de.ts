// Legal text: Meta and Google reviews read these pages; change wording only on purpose, URLs never move.
import type { LegalDocuments } from "./types";

export const de: LegalDocuments = {
	privacy: {
		title: "Datenschutzerklärung",
		description:
			"Wie CommentVia Informationen für die CommentVia-Website und -App erhebt, verwendet, weitergibt, speichert und schützt.",
		lastUpdated: "15. Dezember 2026",
		intro: [
			"Diese Datenschutzerklärung erläutert, wie CommentVia Informationen erhebt und verwendet, wenn du unsere Website besuchst, ein Konto erstellst, Creator-Commerce-Workflows verbindest oder unsere Comment-to-DM-Automatisierungstools nutzt.",
			"Wir haben diesen Hinweis verfasst, um transparent darzustellen, welche Kategorien von Informationen wir verarbeiten, aus welchen Gründen wir sie verwenden, auf welche Dienste wir uns stützen und welche Auswahlmöglichkeiten dir zur Verfügung stehen.",
		],
		sections: [
			{
				title: "Von uns erhobene Informationen",
				items: [
					"Kontoinformationen, wie dein Name, deine E-Mail-Adresse, Daten zur Passwortauthentifizierung, dein Profilbild und Workspace-Einstellungen.",
					"Informationen zu verbundenen Konten, wie Google-, Facebook- und Instagram-Konto-IDs, Profildetails, Zugriffstoken, gewährte Berechtigungsbereiche, Ablaufdatum von Tokens und Verbindungsstatus.",
					"Informationen zu Creator-Workflows, wie von dir verbundene Instagram-Konto-IDs, Beitrags- oder Reel-URLs, Keywords, öffentlicher Antworttext, DM-Linkziele, Regelstatus und Zustellungsanalysen.",
					"Nutzungs- und Geräteinformationen, wie Protokolldaten, Browsertyp, ungefähre Region, aufgerufene Seiten, Interaktionen mit Funktionen, Diagnoseereignisse sowie Cookie- oder ähnliche Technologiekennungen.",
					"Zahlungs- und Abonnementinformationen, sofern kostenpflichtige Tarife aktiviert sind, wie Tarif, Abrechnungsstatus, Rechnungen und Referenzen des Zahlungsdienstleisters. Wir speichern keine vollständigen Kartennummern.",
					"Support-Kommunikation, wie Nachrichten, die du uns sendest, Anhänge, die du bereitstellst, und zugehöriger Kontext zur Fehlerbehebung.",
				],
			},
			{
				title: "Instagram-Daten",
				body: [
					"Wenn du ein professionelles Instagram-Konto verbindest, nutzt CommentVia die offizielle Instagram-API mit den Berechtigungen, die du auf Instagrams eigener Zustimmungsseite erteilst. Wir erheben nur, was deine Keyword-Regeln brauchen.",
				],
				items: [
					"Dein Instagram-Konto: Konto-ID, Benutzername, Profilbild, Kontotyp, die erteilten Berechtigungen und ein Zugriffstoken mit Ablaufdatum. Das Token wird vor dem Speichern verschlüsselt und niemandem angezeigt.",
					"Deine Beiträge: IDs, Vorschaubilder und Links deiner neuesten Beiträge und Reels, damit du wählen kannst, für welchen Beitrag eine Regel gilt.",
					"Kommentare zu deinen Beiträgen: Wenn jemand deinen Beitrag kommentiert, sendet uns Instagram die Kommentar-ID, den Kommentartext, die Beitrags-ID, die Uhrzeit sowie die Instagram-bezogene ID und den Benutzernamen der kommentierenden Person. Wir gleichen den Kommentar mit deinen Regeln ab.",
					"Nachrichten, die wir für dich senden: die private und die öffentliche Antwort auf einen passenden Kommentar, ihre Nachrichten-IDs, der Zustellstatus und ob die Person geantwortet oder den Link geöffnet hat.",
					"Wir lesen keine anderen Instagram-Unterhaltungen von dir, erheben von Kommentierenden nicht mehr als Benutzername und Instagram-bezogene ID und schreiben nie jemandem, der dein Keyword nicht kommentiert hat.",
				],
			},
			{
				title: "Wie wir Instagram-Daten verwenden",
				body: [
					"Wir verwenden Instagram-Daten nur, um die Regeln auszuführen, die du anlegst: um Kommentare abzugleichen, die eine private Antwort zu senden, die Instagram pro Kommentar erlaubt, deine öffentliche Antwort zu posten und dir im Delivery Trail und in deinen Statistiken zu zeigen, was passiert ist. Wir verkaufen sie nicht, nutzen sie nicht für Werbung, erstellen keine Profile der Kommentierenden, verknüpfen sie nicht mit Daten aus anderen Quellen und trainieren damit keine KI-Modelle. Wir teilen sie nur mit Instagram (um deine Antworten zu senden) und mit Dienstleistern, die CommentVia für uns unter Vertraulichkeits- und Datenschutzvereinbarungen betreiben.",
				],
			},
			{
				title: "Wie lange wir Instagram-Daten aufbewahren",
				items: [
					"Zeilen im Delivery Trail (Kommentar, kommentierende Person, Status) sind im kostenlosen Plan 7 Tage und mit Pro 90 Tage sichtbar. Jeder Kommentar und jeder Zustelldatensatz wird 90 Tage nach dem Kommentar endgültig gelöscht, unabhängig vom Plan.",
					"Kommentare, die auf ein Upgrade warten („zurückgehalten“), verfallen nach 7 Tagen, weil Instagram danach keine private Antwort mehr erlaubt.",
					"Dein Zugriffstoken wird aufbewahrt, solange das Konto verbunden ist, und gelöscht, sobald du die Verbindung trennst.",
					"Zahlen ohne personenbezogene Daten (zum Beispiel „120 passende Kommentare im März“) können für deine Statistiken aufbewahrt werden.",
				],
			},
			{
				title: "Instagram-Verbindung trennen und Daten löschen",
				items: [
					"Trennen in CommentVia → Verbindungen: Wir löschen das Zugriffstoken sofort und verarbeiten keine neuen Kommentare mehr. Deine Regeln und dein Trail bleiben, bis du sie löschst oder sie die 90-Tage-Grenze erreichen.",
					"CommentVia aus Instagram entfernen (Instagram → Einstellungen → Apps und Websites): Instagram benachrichtigt uns, wir löschen dein Token und alle mit diesem Konto verknüpften Instagram-Daten und geben Instagram einen Bestätigungscode für die Anfrage.",
					"Alles löschen: Folge der [Anleitung zur Datenlöschung](https://commentvia.com/de/data-deletion/) oder schreib an khanhduyvt0101@gmail.com. Wir schließen die Löschung innerhalb von 30 Tagen ab; Sicherungen werden in ihrem normalen Zyklus überschrieben.",
					"Wenn du einen Beitrag eines Creators kommentiert hast und deine Kommentardaten aus CommentVia entfernt haben möchtest, schreib mit deinem Instagram-Benutzernamen an khanhduyvt0101@gmail.com; wir löschen sie innerhalb von 30 Tagen. Dein Kommentar selbst bleibt auf Instagram; nur der Creator oder du können ihn dort entfernen.",
				],
			},
			{
				title: "Wie wir Informationen verwenden",
				items: [
					"Den CommentVia-Service bereitstellen, absichern und warten.",
					"Konten, Sitzungen, Workspaces, Regeln, Integrationen und Support-Anfragen erstellen und verwalten.",
					"Nutzer über Google oder Facebook authentifizieren, wenn du Social Sign-in wählst.",
					"Angeforderte Links senden, Vorschauen anzeigen, die Leistung von Regeln messen und Creator-Workflows verbessern.",
					"Missbrauch verhindern, Fehler beheben, unsere Nutzungsbedingungen durchsetzen sowie Nutzer und den Service schützen.",
					"Service-, Sicherheits-, Abrechnungs- und Produktmitteilungen senden.",
					"Gesetzliche, steuerliche, buchhalterische, plattformbezogene und regulatorische Verpflichtungen erfüllen.",
				],
			},
			{
				title: "Wie wir Informationen weitergeben",
				body: [
					"Wir verkaufen keine personenbezogenen Informationen. Wir geben Informationen nur weiter, wenn dies erforderlich ist, um CommentVia zu betreiben, deine Anweisungen zu befolgen, Gesetze einzuhalten oder Rechte und Sicherheit zu schützen.",
				],
				items: [
					"Dienstleister, die Infrastruktur hosten und Authentifizierung, Analytics, Abrechnung, Support, E-Mail, Protokolle und Sicherheitsprozesse verarbeiten.",
					"Integrationsanbieter, einschließlich Google, Meta, Facebook und Instagram, wenn du Konten verbindest, dich anmeldest oder Workflows konfigurierst, die von diesen Plattformdiensten abhängen.",
					"Professionelle Berater, Behörden oder Gegenparteien, wenn dies für die Einhaltung gesetzlicher Vorschriften, Sicherheit, Unternehmensübertragungen oder Streitbeilegung angemessen erforderlich ist.",
				],
			},
			{
				title: "Cookies und ähnliche Technologien",
				body: [
					"Wir verwenden Cookies und ähnliche Technologien für Authentifizierung, Sicherheit, Präferenzen, Analytics und Produktdiagnosen. Du kannst Cookies über deinen Browser steuern, aber das Deaktivieren bestimmter Cookies kann dazu führen, dass die App nicht korrekt funktioniert.",
					"Produktanalysen und Fehlerdiagnosen (aufgerufene Seiten, Funktionsereignisse, Fehler und Leistung) werden nur auf unserer Produktiv-Website und -App erfasst und von unserem eigenen Analysedienst verarbeitet. Wir nutzen keine Analyse-, Werbe- oder Sitzungsaufzeichnungs-Tools von Drittanbietern, speichern Ihre IP-Adresse nicht und respektieren die Do-Not-Track-Einstellung Ihres Browsers.",
				],
			},
			{
				title: "Live-Chat",
				body: [
					"Der Chat auf dieser Website und in der CommentVia-App sendet nichts, bevor du darin schreibst. Wenn du schreibst, werden deine Nachrichten, die von dir angegebene E-Mail-Adresse und alle Dateien, Fotos oder Sprachnachrichten, die du anhängst, im Support-Desk von CommentVia gespeichert; Anhänge werden bei unserem Anbieter für Dateispeicher gespeichert. Damit wir schnell antworten können, wird der Text deiner Nachrichten an einen Anbieter von KI-Modellen gesendet, dessen Modell anhand der öffentlichen Dokumentation von CommentVia eine Antwort entwirft oder schreibt; Fragen, die es nicht beantworten kann, gehen an den Entwickler, der jede Unterhaltung lesen kann. Chats werden mit niemandem sonst geteilt und nicht für Analysen oder Werbung verwendet. Unterhaltungen und Anhänge werden aufbewahrt, bis du uns bittest, sie zu löschen (es gibt keine automatische Löschung; die einzige Sicherungskopie des Support-Desks wird jede Nacht ersetzt). Der Chat speichert eine Sitzungskennung in den Cookies und im lokalen Speicher dieses Browsers, damit deine Unterhaltung weitergeht, wenn du zurückkommst; die Sitzung endet nach 180 Tagen ohne Nutzung. Um eine Unterhaltung löschen zu lassen, frag im Chat danach oder schreib an khanhduyvt0101@gmail.com. Die Chat-Software ist Open Source unter der AGPL-3.0; ihr Quellcode ist unter [support.khanhduy.com](https://support.khanhduy.com/static/public/licenses.html) verfügbar.",
				],
			},
			{
				title: "Aufbewahrung",
				body: [
					"Wir bewahren Informationen so lange auf, wie es erforderlich ist, um den Service bereitzustellen, gesetzlichen Verpflichtungen nachzukommen, Streitigkeiten beizulegen, die Sicherheit aufrechtzuerhalten und Vereinbarungen durchzusetzen. Wenn Informationen nicht mehr benötigt werden, löschen, anonymisieren oder aggregieren wir sie, soweit praktikabel.",
					"Für Instagram-Daten gelten die konkreten Fristen unter „Wie lange wir Instagram-Daten aufbewahren“ oben.",
				],
			},
			{
				title: "Sicherheit",
				body: [
					"Wir verwenden administrative, technische und organisatorische Schutzmaßnahmen, die darauf ausgelegt sind, Informationen zu schützen. Kein Internetdienst kann perfekte Sicherheit garantieren. Verwende daher bitte ein starkes Passwort, schütze deine Geräte und kontaktiere uns, wenn du glaubst, dass dein Konto gefährdet ist.",
				],
			},
			{
				title: "Deine Auswahlmöglichkeiten und Rechte",
				items: [
					"Du kannst bestimmte Kontoinformationen über die App oder durch Kontaktaufnahme mit uns abrufen, aktualisieren, exportieren oder löschen.",
					"Je nach deinem Standort hast du möglicherweise Rechte auf Auskunft, Zugriff, Berichtigung, Löschung, Einschränkung, Widerspruch, Übertragbarkeit oder Opt-out bezüglich bestimmter Verarbeitungen.",
					"Einwohner Kaliforniens können Informationen zu den Kategorien der erhobenen personenbezogenen Informationen, Quellen, Zwecken und Offenlegungen anfordern und, sofern anwendbar, Berichtigung oder Löschung verlangen.",
					"Nutzer im Europäischen Wirtschaftsraum, im Vereinigten Königreich und in ähnlichen Regionen haben möglicherweise außerdem Rechte in Bezug auf Rechtsgrundlagen, Beschwerden bei Aufsichtsbehörden und internationale Übermittlungen.",
					"Instagram-Daten: siehe „Instagram-Verbindung trennen und Daten löschen“ oben.",
				],
			},
			{
				title: "Internationale Übermittlungen",
				body: [
					"CommentVia kann Informationen in anderen Ländern als deinem Wohnsitzland verarbeiten. Wenn erforderlich, verwenden wir geeignete Schutzmaßnahmen für internationale Übermittlungen.",
				],
			},
			{
				title: "Kinder",
				body: [
					"CommentVia richtet sich nicht an Kinder unter 13 Jahren, und wir erheben nicht wissentlich personenbezogene Informationen von Kindern. Wenn du glaubst, dass ein Kind Informationen bereitgestellt hat, kontaktiere uns, damit wir geeignete Maßnahmen ergreifen können.",
				],
			},
			{
				title: "Änderungen und Kontakt",
				body: [
					"Wir können diese Datenschutzerklärung aktualisieren, wenn sich der Service ändert. Bei wesentlichen Änderungen werden wir angemessene Schritte unternehmen, um Nutzer zu benachrichtigen. Kontaktiere khanhduyvt0101@gmail.com bei Datenschutzanfragen oder Fragen.",
				],
			},
		],
	},
	terms: {
		title: "Nutzungsbedingungen",
		description:
			"Die Regeln für die Nutzung von CommentVia, einschließlich Konten, zulässiger Nutzung, Abonnements, Integrationen, Inhalten und Haftung.",
		lastUpdated: "28. Juni 2026",
		intro: [
			"Diese Nutzungsbedingungen regeln deinen Zugriff auf und deine Nutzung von CommentVia. Indem du ein Konto erstellst, Integrationen verbindest oder den Service nutzt, stimmst du diesen Bedingungen zu.",
			"Wenn du CommentVia für ein Unternehmen oder einen Kunden nutzt, bestätigst du, dass du berechtigt bist, diese Bedingungen für diese Organisation zu akzeptieren.",
		],
		sections: [
			{
				title: "Der Service",
				body: [
					"CommentVia bietet Tools, mit denen Creator und Unternehmen Instagram-Workflows von Kommentaren zu DM konfigurieren, Keyword-Regeln verwalten, Antworten in der Vorschau anzeigen und Performance-Analysen prüfen können. Funktionen können sich ändern, wenn wir den Service verbessern oder auf Plattformanforderungen reagieren.",
				],
			},
			{
				title: "Konten und Sicherheit",
				items: [
					"Sie müssen korrekte Kontoinformationen angeben und diese aktuell halten.",
					"Sie sind für Aktivitäten unter Ihrem Konto sowie für den Schutz von Passwörtern, Sitzungen und verbundenen Konten verantwortlich.",
					"Sie müssen uns umgehend benachrichtigen, wenn Sie unbefugten Zugriff oder Missbrauch vermuten.",
				],
			},
			{
				title: "Ihre Inhalte und Daten",
				body: [
					"Sie behalten das Eigentum an Inhalten und Daten, die Sie an CommentVia übermitteln, einschließlich Regeltexten, Links, Keywords, Kontokonfigurationen und verbundenen Workflow-Daten. Sie gewähren CommentVia die Rechte, die erforderlich sind, um diese Inhalte zu hosten, zu verarbeiten, zu übertragen, anzuzeigen und zu nutzen, damit der Service bereitgestellt und verbessert werden kann.",
				],
			},
			{
				title: "Zulässige Nutzung",
				items: [
					"Verwenden Sie CommentVia nicht für Spam, irreführende Nachrichten, rechtswidrige Werbeaktionen, Belästigung oder Inhalte, die gegen Plattformregeln verstoßen.",
					"Sie dürfen den Service nicht zurückentwickeln, überlasten, scrapen, stören oder Sicherheitskontrollen umgehen.",
					"Laden Sie keinen schädlichen Code hoch und verwenden Sie CommentVia nicht, um schädliches, rechtsverletzendes oder illegales Material zu übertragen.",
					"Machen Sie keine falschen Angaben zu Ihrer Identität, Ihren Berechtigungen, Produkten, Preisen oder Zugehörigkeiten.",
				],
			},
			{
				title: "Instagram und Drittanbieterplattformen",
				body: [
					"CommentVia ist von Drittanbieterdiensten wie Meta und Instagram abhängig. Ihre Nutzung dieser Dienste unterliegt deren Bedingungen, Richtlinien, Berechtigungen, Prüfprozessen, Ratenlimits und Verfügbarkeit. Wir sind nicht verantwortlich für Änderungen an Drittanbieterplattformen, Ausfälle, Kontomaßnahmen oder Berechtigungsentscheidungen.",
				],
			},
			{
				title: "Abonnements und Zahlung",
				body: [
					"Wenn kostenpflichtige Tarife angeboten werden, werden Gebühren, Abrechnungszeiträume, Verlängerungsbedingungen und enthaltene Nutzung beim Checkout oder in der App angezeigt. Sofern nicht anders angegeben, verlängern sich Abonnements, bis sie gekündigt werden. Es können Steuern anfallen. Zahlungen können von Drittanbietern verarbeitet werden.",
				],
			},
			{
				title: "Beta-Funktionen",
				body: [
					"Wir können Vorschauen, Beta-Funktionen, Vorlagen oder experimentelle Integrationen anbieten. Diese können jederzeit geändert, eingeschränkt oder eingestellt werden und weniger zuverlässig sein als allgemein verfügbare Funktionen.",
				],
			},
			{
				title: "Aussetzung und Beendigung",
				body: [
					"Sie können die Nutzung von CommentVia jederzeit einstellen. Wir können den Zugriff aussetzen oder beenden, wenn Sie gegen diese Bedingungen verstoßen, ein Sicherheits- oder Rechtsrisiko schaffen, geschuldete Beträge nicht zahlen oder den Service in einer Weise nutzen, die Nutzern, Plattformen oder CommentVia schaden kann.",
				],
			},
			{
				title: "Haftungsausschlüsse",
				body: [
					"CommentVia wird „wie besehen“ und „wie verfügbar“ bereitgestellt. Wir garantieren keine ununterbrochene Verfügbarkeit, bestimmte Verkaufsergebnisse, Plattformfreigaben, Nachrichtenzustellung oder fehlerfreien Betrieb.",
				],
			},
			{
				title: "Haftungsbeschränkung",
				body: [
					"Soweit gesetzlich maximal zulässig, haftet CommentVia nicht für indirekte, beiläufige, besondere, Folge-, exemplarische oder punitive Schäden oder für entgangene Gewinne, Umsätze, Goodwill, Daten oder Geschäftschancen. Unsere Gesamthaftung für Ansprüche im Zusammenhang mit dem Service ist auf die Beträge beschränkt, die Sie in den 12 Monaten vor dem Anspruch für den Service an CommentVia gezahlt haben.",
				],
			},
			{
				title: "Änderungen und Kontakt",
				body: [
					"Wir können diese Bedingungen aktualisieren, wenn sich der Service ändert. Die fortgesetzte Nutzung nach Aktualisierungen bedeutet, dass Sie die überarbeiteten Bedingungen akzeptieren. Kontaktieren Sie khanhduyvt0101@gmail.com bei Fragen zu diesen Bedingungen.",
				],
			},
		],
	},
	"data-deletion": {
		title: "Anweisungen zur Datenlöschung",
		description:
			"So beantragen Sie die Löschung von CommentVia-Konto-, Meta-, Instagram-, Facebook- und Google-Verbindungsdaten.",
		lastUpdated: "15. Dezember 2026",
		intro: [
			"Sie können jederzeit die Löschung Ihrer CommentVia-Kontodaten und verbundenen Plattformdaten beantragen.",
			"Diese Seite wird für die Meta App Review, die Google OAuth-Verifizierung und für Nutzer bereitgestellt, die Daten entfernen möchten, die mit verbundenen Instagram-, Facebook- oder Google-Konten verknüpft sind.",
		],
		sections: [
			{
				title: "Selbst löschen",
				items: [
					"Verbindung trennen: Öffnen Sie in CommentVia die Verbindungen und trennen Sie das Konto. Wir löschen dessen Zugriffstoken sofort und verarbeiten keine neuen Kommentare mehr.",
					"CommentVia aus Instagram entfernen: Gehen Sie in Instagram zu Einstellungen → Apps und Websites und entfernen Sie CommentVia. Instagram benachrichtigt uns, und wir löschen Ihr Token und alle mit diesem Konto verknüpften Instagram-Daten.",
					"Um alles zu löschen, einschließlich Ihres CommentVia-Kontos, folgen Sie „So beantragen Sie die Löschung“ unten.",
				],
			},
			{
				title: "So beantragen Sie die Löschung",
				items: [
					"Senden Sie eine E-Mail an khanhduyvt0101@gmail.com von der E-Mail-Adresse, die mit Ihrem CommentVia-Konto verknüpft ist.",
					"Verwenden Sie die Betreffzeile: CommentVia data deletion request.",
					"Teilen Sie uns mit, ob Sie nur verbundene Plattformdaten oder Ihr vollständiges CommentVia-Konto löschen möchten.",
				],
			},
			{
				title: "Was wir löschen",
				items: [
					"Kontoprofilinformationen, Workspace-Einstellungen, Sitzungen und Authentifizierungsdatensätze, soweit gesetzlich zulässig.",
					"Von CommentVia gespeicherte Kennungen und Tokens verbundener Instagram-, Facebook- und Google-Konten.",
					"Automatisierungsregeln, Beitrags-URLs, Keywords, öffentliche Antworten, DM-Linkziele und zugehörige Analysen, die mit Ihrem Workspace verknüpft sind.",
				],
			},
			{
				title: "Wenn Sie den Beitrag eines Creators kommentiert haben",
				body: [
					"Wenn Sie den Beitrag eines Creators kommentiert haben, der CommentVia nutzt, und Ihre Kommentardaten aus CommentVia entfernt haben möchten, schreiben Sie mit Ihrem Instagram-Benutzernamen an khanhduyvt0101@gmail.com; wir löschen sie innerhalb von 30 Tagen. Ihr Kommentar selbst bleibt auf Instagram; nur der Creator oder Sie können ihn dort entfernen.",
				],
			},
			{
				title: "Meta Data Deletion Callback",
				body: [
					"Wenn Meta eine signierte Datenlöschungsanfrage sendet, überprüft CommentVia die Anfrage und gibt einen Bestätigungscode mit einer Status-URL zurück. Anschließend entfernen wir Daten, die mit dem Meta-Nutzer oder dem verbundenen Geschäftskonto verknüpft sind, sofern sie in unseren Systemen vorhanden sind.",
				],
			},
			{
				title: "Ausnahmen bei der Aufbewahrung",
				body: [
					"Wir können begrenzte Datensätze aufbewahren, wenn dies für Sicherheit, Betrugsprävention, gesetzliche Compliance, Buchhaltung, Streitbeilegung oder Backup-Wiederherstellung erforderlich ist. Aufbewahrte Datensätze werden gelöscht oder anonymisiert, wenn sie nicht mehr benötigt werden.",
				],
			},
			{
				title: "Zeitplan",
				body: [
					"Wir bemühen uns, Löschungsanfragen innerhalb von 30 Tagen abzuschließen, sofern nicht gesetzlich, durch eine Sicherheitsprüfung oder durch Plattformverifizierung ein längerer Zeitraum erforderlich ist.",
				],
			},
		],
	},
};
