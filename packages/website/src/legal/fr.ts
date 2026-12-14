// Moved verbatim from app.tsx (legal text must not change).
import type { LegalDocuments } from "./types";

export const fr: LegalDocuments = {
	privacy: {
		title: "Politique de confidentialité",
		description:
			"Comment CommentVia collecte, utilise, partage, conserve et protège les informations pour le site web et l’application CommentVia.",
		lastUpdated: "14 décembre 2026",
		intro: [
			"Cette Politique de confidentialité explique comment CommentVia collecte et utilise les informations lorsque vous visitez notre site web, créez un compte, connectez des workflows de creator-commerce ou utilisez nos outils d’automatisation du commentaire au DM.",
			"Nous avons rédigé cet avis afin d’expliquer clairement les catégories d’informations que nous traitons, les raisons pour lesquelles nous les utilisons, les services sur lesquels nous nous appuyons et les choix qui s’offrent à vous.",
		],
		sections: [
			{
				title: "Informations que nous collectons",
				items: [
					"Informations de compte, telles que votre nom, votre adresse e-mail, les données d’authentification par mot de passe, votre image de profil et vos préférences d’espace de travail.",
					"Informations de comptes connectés, telles que les identifiants de comptes Google, Facebook et Instagram, les détails de profil, les jetons d’accès, les portées accordées, l’expiration des jetons et l’état de connexion.",
					"Informations relatives aux workflows de créateur, telles que les identifiants de comptes Instagram que vous connectez, les URL de publications ou de Reel, les mots-clés, le texte des réponses publiques, les destinations de liens DM, l’état des règles et les analyses de diffusion.",
					"Informations d’utilisation et d’appareil, telles que les données de journal, le type de navigateur, la région approximative, les pages consultées, les interactions avec les fonctionnalités, les événements de diagnostic et les identifiants de cookies ou de technologies similaires.",
					"Informations de paiement et d’abonnement, si des offres payantes sont activées, telles que l’offre, le statut de facturation, les factures et les références du prestataire de paiement. Nous ne stockons pas les numéros de carte complets.",
					"Communications avec le support, telles que les messages que vous nous envoyez, les pièces jointes que vous choisissez de fournir et le contexte de dépannage associé.",
				],
			},
			{
				title: "Comment nous utilisons les informations",
				items: [
					"Fournir, sécuriser et maintenir le service CommentVia.",
					"Créer et gérer les comptes, les sessions, les espaces de travail, les règles, les intégrations et les demandes de support.",
					"Authentifier les utilisateurs avec Google ou Facebook lorsque vous choisissez la connexion via un réseau social.",
					"Envoyer les liens demandés, afficher des aperçus, mesurer les performances des règles et améliorer les workflows de créateur.",
					"Prévenir les abus, résoudre les erreurs, faire respecter nos Conditions et protéger les utilisateurs ainsi que le service.",
					"Envoyer des communications relatives au service, à la sécurité, à la facturation et au produit.",
					"Respecter les obligations légales, fiscales, comptables, de plateforme et réglementaires.",
				],
			},
			{
				title: "Comment nous partageons les informations",
				body: [
					"Nous ne vendons pas d’informations personnelles. Nous partageons les informations uniquement lorsque cela est nécessaire pour exploiter CommentVia, suivre vos instructions, respecter la loi ou protéger les droits et la sécurité.",
				],
				items: [
					"Prestataires de services qui hébergent l’infrastructure, traitent l’authentification, l’analytique, la facturation, le support, les e-mails, les journaux et les opérations de sécurité.",
					"Fournisseurs d’intégrations, notamment Google, Meta, Facebook et Instagram, lorsque vous connectez des comptes, vous connectez ou configurez des workflows qui dépendent des services de ces plateformes.",
					"Conseillers professionnels, autorités ou cocontractants lorsque cela est raisonnablement nécessaire pour la conformité légale, la sécurité, les transferts d’entreprise ou la résolution de litiges.",
				],
			},
			{
				title: "Cookies et technologies similaires",
				body: [
					"Nous utilisons des cookies et des technologies similaires pour l’authentification, la sécurité, les préférences, l’analytique et les diagnostics produit. Vous pouvez contrôler les cookies depuis votre navigateur, mais la désactivation de certains cookies peut empêcher l’application de fonctionner correctement.",
					"Les statistiques produit et les diagnostics d'erreurs (pages vues, événements de fonctionnalités, erreurs et performances) sont collectés uniquement sur notre site et notre application de production, et traités par notre propre service d'analyse. Nous n'utilisons aucun outil tiers d'analyse, de publicité ou d'enregistrement de session, nous ne conservons pas votre adresse IP et nous respectons le réglage Do Not Track de votre navigateur.",
				],
			},
			{
				title: "Chat en direct",
				body: [
					"Le chat de ce site et de l'application CommentVia n'envoie rien tant que vous n'y écrivez pas. Lorsque vous écrivez, vos messages, l'adresse e-mail que vous indiquez et les fichiers, photos ou messages vocaux que vous joignez sont stockés dans le service d'assistance de CommentVia ; les pièces jointes sont stockées dans Cloudflare R2. Pour répondre rapidement, le texte de vos messages est envoyé à Google Gemini (Vertex AI), qui rédige un brouillon de réponse ou une réponse à partir de la documentation publique de CommentVia ; les questions auxquelles il ne peut pas répondre sont transmises au développeur, qui peut lire chaque conversation. Les conversations ne sont partagées avec personne d'autre et ne servent ni à l'analyse ni à la publicité. Les conversations et les pièces jointes sont conservées jusqu'à ce que vous nous demandiez de les supprimer (il n'y a pas de suppression automatique ; l'unique copie de sauvegarde du service d'assistance est remplacée chaque nuit). Le chat conserve un identifiant de session dans les cookies et le stockage local de ce navigateur afin que votre conversation reprenne à votre retour ; la session prend fin après 180 jours sans utilisation. Pour faire supprimer une conversation, demandez-le dans le chat ou écrivez à khanhduyvt0101@gmail.com. Le logiciel du chat est open source sous licence AGPL-3.0 ; son code source est disponible sur [support.khanhduy.com](https://support.khanhduy.com/static/public/licenses.html).",
				],
			},
			{
				title: "Conservation",
				body: [
					"Nous conservons les informations aussi longtemps que nécessaire pour fournir le service, respecter les obligations légales, résoudre les litiges, maintenir la sécurité et faire appliquer les accords. Lorsque les informations ne sont plus nécessaires, nous les supprimons, les anonymisons ou les agrégeons lorsque cela est possible.",
				],
			},
			{
				title: "Sécurité",
				body: [
					"Nous utilisons des mesures de protection administratives, techniques et organisationnelles conçues pour protéger les informations. Aucun service internet ne peut garantir une sécurité parfaite ; veuillez donc utiliser un mot de passe robuste, protéger vos appareils et nous contacter si vous pensez que votre compte est exposé à un risque.",
				],
			},
			{
				title: "Vos choix et vos droits",
				items: [
					"Vous pouvez accéder à certaines informations de compte, les mettre à jour, les exporter ou les supprimer via l’application ou en nous contactant.",
					"Selon votre lieu de résidence, vous pouvez disposer de droits vous permettant de connaître, d’accéder, de corriger, de supprimer, de limiter, de vous opposer, de transférer ou de refuser certains traitements.",
					"Les résidents de Californie peuvent demander des informations sur les catégories d’informations personnelles collectées, les sources, les finalités, les divulgations, et peuvent demander une correction ou une suppression lorsque cela s’applique.",
					"Les utilisateurs de l’Espace économique européen, du Royaume-Uni et de régions similaires peuvent également disposer de droits liés aux bases légales, aux réclamations auprès d’une autorité de contrôle et aux transferts internationaux.",
				],
			},
			{
				title: "Transferts internationaux",
				body: [
					"CommentVia peut traiter des informations dans des pays autres que celui où vous vivez. Lorsque cela est requis, nous utilisons des garanties appropriées pour les transferts internationaux.",
				],
			},
			{
				title: "Enfants",
				body: [
					"CommentVia ne s’adresse pas aux enfants de moins de 13 ans, et nous ne collectons pas sciemment d’informations personnelles auprès d’enfants. Si vous pensez qu’un enfant a fourni des informations, contactez-nous afin que nous puissions prendre les mesures appropriées.",
				],
			},
			{
				title: "Modifications et contact",
				body: [
					"Nous pouvons mettre à jour cette Politique de confidentialité à mesure que le service évolue. Si les modifications sont importantes, nous prendrons des mesures raisonnables pour en informer les utilisateurs. Contactez khanhduyvt0101@gmail.com pour toute demande ou question relative à la confidentialité.",
				],
			},
		],
	},
	terms: {
		title: "Conditions d’utilisation",
		description:
			"Les règles d’utilisation de CommentVia, notamment les comptes, l’utilisation acceptable, les abonnements, les intégrations, le contenu et la responsabilité.",
		lastUpdated: "28 juin 2026",
		intro: [
			"Ces Conditions d’utilisation régissent votre accès à CommentVia et votre utilisation de celui-ci. En créant un compte, en connectant des intégrations ou en utilisant le service, vous acceptez ces Conditions.",
			"Si vous utilisez CommentVia pour une entreprise ou un client, vous confirmez disposer de l’autorité nécessaire pour accepter ces Conditions au nom de cette organisation.",
		],
		sections: [
			{
				title: "Le Service",
				body: [
					"CommentVia fournit aux créateurs et aux entreprises des outils pour configurer des workflows de commentaires Instagram vers DM, gérer des règles de mots-clés, prévisualiser les réponses et consulter les analyses de performance. Les fonctionnalités peuvent évoluer à mesure que nous améliorons le service ou répondons aux exigences des plateformes.",
				],
			},
			{
				title: "Comptes et sécurité",
				items: [
					"Vous devez fournir des informations de compte exactes et les tenir à jour.",
					"Vous êtes responsable de l’activité effectuée depuis votre compte, ainsi que de la protection des mots de passe, des sessions et des comptes connectés.",
					"Vous devez nous informer rapidement si vous soupçonnez un accès non autorisé ou une utilisation abusive.",
				],
			},
			{
				title: "Votre contenu et vos données",
				body: [
					"Vous conservez la propriété du contenu et des données que vous soumettez à CommentVia, y compris le texte des règles, les liens, les mots-clés, la configuration du compte et les données des workflows connectés. Vous accordez à CommentVia les droits nécessaires pour héberger, traiter, transmettre, afficher et utiliser ce contenu afin de fournir et d’améliorer le service.",
				],
			},
			{
				title: "Utilisation acceptable",
				items: [
					"N’utilisez pas CommentVia pour du spam, des messages trompeurs, des promotions illégales, du harcèlement ou du contenu qui enfreint les règles des plateformes.",
					"Ne procédez pas à l’ingénierie inverse du service, ne le surchargez pas, ne l’explorez pas par scraping, ne le perturbez pas et ne contournez pas ses contrôles de sécurité.",
					"Ne téléversez pas de code malveillant et n’utilisez pas CommentVia pour transmettre du contenu nuisible, contrefaisant ou illégal.",
					"Ne donnez pas une fausse représentation de votre identité, de vos autorisations, de vos produits, de vos prix ou de vos affiliations.",
				],
			},
			{
				title: "Instagram et plateformes tierces",
				body: [
					"CommentVia dépend de services tiers tels que Meta et Instagram. Votre utilisation de ces services est soumise à leurs conditions, politiques, autorisations, processus de vérification, limites de débit et disponibilité. Nous ne sommes pas responsables des changements de plateformes tierces, des interruptions, des mesures prises à l’égard des comptes ni des décisions relatives aux autorisations.",
				],
			},
			{
				title: "Abonnements et paiement",
				body: [
					"Si des offres payantes sont proposées, les frais, périodes de facturation, modalités de renouvellement et l’utilisation incluse seront indiqués au moment du paiement ou dans l’application. Sauf indication contraire, les abonnements se renouvellent jusqu’à leur annulation. Des taxes peuvent s’appliquer. Les paiements peuvent être traités par des prestataires tiers.",
				],
			},
			{
				title: "Fonctionnalités bêta",
				body: [
					"Nous pouvons proposer des aperçus, des fonctionnalités bêta, des modèles ou des intégrations expérimentales. Ceux-ci peuvent être modifiés, limités ou interrompus à tout moment et peuvent être moins fiables que les fonctionnalités généralement disponibles.",
				],
			},
			{
				title: "Suspension et résiliation",
				body: [
					"Vous pouvez cesser d’utiliser CommentVia à tout moment. Nous pouvons suspendre ou résilier l’accès si vous enfreignez les présentes Conditions, créez un risque de sécurité ou juridique, ne payez pas les montants dus ou utilisez le service d’une manière susceptible de nuire aux utilisateurs, aux plateformes ou à CommentVia.",
				],
			},
			{
				title: "Avis de non-responsabilité",
				body: [
					"CommentVia est fourni « en l’état » et « selon disponibilité ». Nous ne garantissons pas une disponibilité ininterrompue, des résultats de vente précis, l’approbation par une plateforme, la livraison des messages ni un fonctionnement sans erreur.",
				],
			},
			{
				title: "Limitation de responsabilité",
				body: [
					"Dans toute la mesure permise par la loi, CommentVia ne pourra être tenu responsable des dommages indirects, accessoires, spéciaux, consécutifs, exemplaires ou punitifs, ni des pertes de bénéfices, de revenus, de clientèle, de données ou d’opportunités commerciales. Notre responsabilité globale pour les réclamations liées au service est limitée aux montants que vous avez payés à CommentVia pour le service au cours des 12 mois précédant la réclamation.",
				],
			},
			{
				title: "Modifications et contact",
				body: [
					"Nous pouvons mettre à jour les présentes Conditions à mesure que le service évolue. La poursuite de l’utilisation après les mises à jour signifie que vous acceptez les Conditions révisées. Contactez khanhduyvt0101@gmail.com pour toute question concernant les présentes Conditions.",
				],
			},
		],
	},
	"data-deletion": {
		title: "Instructions de suppression des données",
		description:
			"Comment demander la suppression des données de votre compte CommentVia et des connexions Meta, Instagram, Facebook et Google.",
		lastUpdated: "28 juin 2026",
		intro: [
			"Vous pouvez demander la suppression des données de votre compte CommentVia et des données de plateformes connectées à tout moment.",
			"Cette page est fournie pour l’examen de l’application par Meta, la vérification Google OAuth et les utilisateurs qui souhaitent supprimer les données associées à des comptes Instagram, Facebook ou Google connectés.",
		],
		sections: [
			{
				title: "Comment demander la suppression",
				items: [
					"Envoyez un e-mail à khanhduyvt0101@gmail.com depuis l’adresse e-mail associée à votre compte CommentVia.",
					"Utilisez l’objet suivant : Demande de suppression des données CommentVia.",
					"Indiquez-nous si vous souhaitez supprimer uniquement les données de plateformes connectées ou l’intégralité de votre compte CommentVia.",
				],
			},
			{
				title: "Ce que nous supprimons",
				items: [
					"Les informations de profil du compte, les préférences de l’espace de travail, les sessions et les enregistrements d’authentification lorsque la loi le permet.",
					"Les identifiants et jetons des comptes Instagram, Facebook et Google connectés stockés par CommentVia.",
					"Les règles d’automatisation, les URL de publications, les mots-clés, les réponses publiques, les destinations de liens DM et les analyses associées à votre espace de travail.",
				],
			},
			{
				title: "Callback de suppression des données Meta",
				body: [
					"Lorsque Meta envoie une demande de suppression de données signée, CommentVia vérifie la demande et renvoie un code de confirmation avec une URL de statut. Nous supprimons ensuite les données associées à l’utilisateur Meta ou au compte professionnel connecté lorsqu’elles existent dans nos systèmes.",
				],
			},
			{
				title: "Exceptions de conservation",
				body: [
					"Nous pouvons conserver des enregistrements limités lorsque cela est requis pour la sécurité, la prévention de la fraude, la conformité légale, la comptabilité, la résolution des litiges ou la récupération de sauvegardes. Les enregistrements conservés sont supprimés ou anonymisés lorsqu’ils ne sont plus nécessaires.",
				],
			},
			{
				title: "Délais",
				body: [
					"Nous nous efforçons de traiter les demandes de suppression dans un délai de 30 jours, sauf si une période plus longue est requise par la loi, un examen de sécurité ou une vérification de plateforme.",
				],
			},
		],
	},
};
