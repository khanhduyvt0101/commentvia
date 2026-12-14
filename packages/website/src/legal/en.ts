// Legal text: Meta and Google reviews read these pages; change wording only on purpose, URLs never move.
import type { LegalDocuments } from "./types";

export const en: LegalDocuments = {
	privacy: {
		title: "Privacy Policy",
		description:
			"How CommentVia collects, uses, shares, retains, and protects information for the CommentVia website and app.",
		lastUpdated: "December 15, 2026",
		intro: [
			"This Privacy Policy explains how CommentVia collects and uses information when you visit our website, create an account, connect creator-commerce workflows, or use our comment-to-DM automation tools.",
			"We wrote this notice to be clear about the categories of information we handle, the reasons we use it, the services we rely on, and the choices available to you.",
		],
		sections: [
			{
				title: "Information We Collect",
				items: [
					"Account information, such as your name, email address, password authentication data, profile image, and workspace preferences.",
					"Connected account information, such as Google, Facebook, and Instagram account identifiers, profile details, access tokens, granted scopes, token expiry, and connection status.",
					"Creator workflow information, such as Instagram account identifiers you connect, post or Reel URLs, keywords, public reply text, DM link destinations, rule status, and delivery analytics.",
					"Usage and device information, such as log data, browser type, approximate region, pages viewed, feature interactions, diagnostic events, and cookie or similar technology identifiers.",
					"Payment and subscription information, if paid plans are enabled, such as plan, billing status, invoices, and payment processor references. We do not store full card numbers.",
					"Support communications, such as messages you send us, attachments you choose to provide, and related troubleshooting context.",
				],
			},
			{
				title: "Instagram Data",
				body: [
					"When you connect an Instagram professional account, CommentVia uses Instagram's official API with the permissions you approve on Instagram's own consent screen. We collect only what your keyword rules need.",
				],
				items: [
					"Your Instagram account: account ID, username, profile picture, account type, the permissions you granted, and an access token with its expiry date. The token is encrypted before it is stored and is never shown to anyone.",
					"Your posts: IDs, thumbnails and links of your recent posts and Reels, so you can choose which post a rule applies to.",
					"Comments on your posts: when someone comments on your post, Instagram sends us the comment ID, the comment text, the post ID, the time, and the commenter's Instagram-scoped ID and username. We check the comment against your rules.",
					"Messages we send for you: the private reply and public reply sent for a matching comment, their message IDs, the delivery status, and whether the person replied or opened the link.",
					"We do not read your other Instagram conversations, we do not collect commenters' profiles beyond their username and Instagram-scoped ID, and we never message anyone who did not comment your keyword.",
				],
			},
			{
				title: "How We Use Instagram Data",
				body: [
					"We use Instagram data only to run the rules you create: to match comments, send the one private reply Instagram allows per comment, post your public reply, and show you what happened in your Delivery Trail and statistics. We do not sell it, use it for advertising, build profiles of the people who comment, combine it with data from other sources, or use it to train AI models. We share it only with Instagram (to send your replies) and with service providers that run CommentVia for us under confidentiality and data-protection terms.",
				],
			},
			{
				title: "How Long We Keep Instagram Data",
				items: [
					"Delivery Trail rows (comment, commenter, status) are visible for 7 days on the Free plan and 90 days on Pro. Every comment and delivery record is permanently deleted 90 days after the comment, whatever your plan.",
					'Comments waiting for an upgrade ("held") expire after 7 days, because Instagram does not allow a private reply after that.',
					"Your access token is kept while the account is connected and deleted as soon as you disconnect.",
					'Counts without personal data (for example "120 comments matched in March") may be kept for your statistics.',
				],
			},
			{
				title: "Disconnecting and Deleting Instagram Data",
				items: [
					"Disconnect in CommentVia → Connections: we delete the access token at once and stop processing new comments. Your rules and Trail stay until you delete them or they reach the 90-day limit.",
					"Remove CommentVia from Instagram (Instagram → Settings → Apps and websites): Instagram notifies us and we delete your token and all Instagram data linked to that account, and give Instagram a confirmation code for the request.",
					"Delete everything: follow the [data deletion instructions](https://commentvia.com/en/data-deletion/) or email khanhduyvt0101@gmail.com. We complete deletion within 30 days; backups are overwritten on their normal cycle.",
					"If you commented on a creator's post and want your comment data removed from CommentVia, email khanhduyvt0101@gmail.com with your Instagram username; we delete it within 30 days. Your comment itself stays on Instagram; only the creator or you can remove it there.",
				],
			},
			{
				title: "How We Use Information",
				items: [
					"Provide, secure, and maintain the CommentVia service.",
					"Create and manage accounts, sessions, workspaces, rules, integrations, and support requests.",
					"Authenticate users with Google or Facebook when you choose social sign-in.",
					"Send requested links, show previews, measure rule performance, and improve creator workflows.",
					"Prevent abuse, troubleshoot errors, enforce our Terms, and protect users and the service.",
					"Send service, security, billing, and product communications.",
					"Comply with legal, tax, accounting, platform, and regulatory obligations.",
				],
			},
			{
				title: "How We Share Information",
				body: [
					"We do not sell personal information. We share information only when needed to operate CommentVia, follow your instructions, comply with law, or protect rights and safety.",
				],
				items: [
					"Service providers that host infrastructure, process authentication, analytics, billing, support, email, logs, and security operations.",
					"Integration providers, including Google, Meta, Facebook, and Instagram, when you connect accounts, sign in, or configure workflows that depend on those platform services.",
					"Professional advisors, authorities, or counterparties when reasonably necessary for legal compliance, security, business transfers, or dispute resolution.",
				],
			},
			{
				title: "Cookies and Similar Technologies",
				body: [
					"We use cookies and similar technologies for authentication, security, preferences, analytics, and product diagnostics. You can control cookies through your browser, but disabling some cookies may prevent the app from working correctly.",
					"Product analytics and error diagnostics (pages viewed, feature events, errors, and performance) are collected only on our production website and app and are processed by our own analytics service. We use no third-party analytics, advertising, or session-recording tools, we do not store your IP address, and we respect your browser's Do Not Track setting.",
				],
			},
			{
				title: "Live Chat",
				body: [
					"The chat on this website and in the CommentVia app sends nothing until you write in it. When you do, your messages, the email address you give and any files, photos or voice messages you attach are stored in CommentVia's support desk; attachments are stored with our file storage provider. To answer quickly, the text of your messages is sent to an AI model provider, whose model drafts or writes an answer from CommentVia's public documentation; questions it cannot answer go to the developer, who can read every conversation. Chats are not shared with anyone else and are not used for analytics or advertising. Conversations and attachments are kept until you ask us to delete them (there is no automatic deletion; the desk's single backup copy is replaced every night). The chat keeps a session identifier in this browser's cookies and local storage so your conversation continues when you come back; the session ends after 180 days without use. To have a conversation deleted, ask in the chat or email khanhduyvt0101@gmail.com. The chat software is open source under the AGPL-3.0; its source code is available at [support.khanhduy.com](https://support.khanhduy.com/static/public/licenses.html).",
				],
			},
			{
				title: "Retention",
				body: [
					"We keep information for as long as needed to provide the service, comply with legal obligations, resolve disputes, maintain security, and enforce agreements. When information is no longer needed, we delete, de-identify, or aggregate it where practical.",
					"Instagram data follows the specific periods in “How Long We Keep Instagram Data” above.",
				],
			},
			{
				title: "Security",
				body: [
					"We use administrative, technical, and organizational safeguards designed to protect information. No internet service can guarantee perfect security, so please use a strong password, protect your devices, and contact us if you believe your account is at risk.",
				],
			},
			{
				title: "Your Choices and Rights",
				items: [
					"You may access, update, export, or delete certain account information through the app or by contacting us.",
					"Depending on your location, you may have rights to know, access, correct, delete, restrict, object, port, or opt out of certain processing.",
					"California residents may request information about categories of personal information collected, sources, purposes, disclosures, and may request correction or deletion where applicable.",
					"European Economic Area, United Kingdom, and similar-region users may also have rights related to legal bases, supervisory authority complaints, and international transfers.",
					"Instagram data: see “Disconnecting and Deleting Instagram Data” above.",
				],
			},
			{
				title: "International Transfers",
				body: [
					"CommentVia may process information in countries other than where you live. When required, we use appropriate safeguards for international transfers.",
				],
			},
			{
				title: "Children",
				body: [
					"CommentVia is not directed to children under 13, and we do not knowingly collect personal information from children. If you believe a child provided information, contact us so we can take appropriate action.",
				],
			},
			{
				title: "Changes and Contact",
				body: [
					"We may update this Privacy Policy as the service changes. If changes are material, we will take reasonable steps to notify users. Contact khanhduyvt0101@gmail.com with privacy requests or questions.",
				],
			},
		],
	},
	terms: {
		title: "Terms of Service",
		description:
			"The rules for using CommentVia, including accounts, acceptable use, subscriptions, integrations, content, and liability.",
		lastUpdated: "June 28, 2026",
		intro: [
			"These Terms of Service govern your access to and use of CommentVia. By creating an account, connecting integrations, or using the service, you agree to these Terms.",
			"If you use CommentVia for a company or client, you confirm that you have authority to accept these Terms for that organization.",
		],
		sections: [
			{
				title: "The Service",
				body: [
					"CommentVia provides tools for creators and businesses to configure Instagram comment-to-DM workflows, manage keyword rules, preview replies, and review performance analytics. Features may change as we improve the service or respond to platform requirements.",
				],
			},
			{
				title: "Accounts and Security",
				items: [
					"You must provide accurate account information and keep it current.",
					"You are responsible for activity under your account and for protecting passwords, sessions, and connected accounts.",
					"You must notify us promptly if you suspect unauthorized access or misuse.",
				],
			},
			{
				title: "Your Content and Data",
				body: [
					"You retain ownership of content and data you submit to CommentVia, including rule text, links, keywords, account configuration, and connected workflow data. You grant CommentVia the rights needed to host, process, transmit, display, and use that content to provide and improve the service.",
				],
			},
			{
				title: "Acceptable Use",
				items: [
					"Do not use CommentVia for spam, deceptive messaging, unlawful promotions, harassment, or content that violates platform rules.",
					"Do not reverse engineer, overload, scrape, disrupt, or bypass security controls of the service.",
					"Do not upload malicious code or use CommentVia to transmit harmful, infringing, or illegal material.",
					"Do not misrepresent your identity, permissions, products, prices, or affiliations.",
				],
			},
			{
				title: "Instagram and Third-Party Platforms",
				body: [
					"CommentVia depends on third-party services such as Meta and Instagram. Your use of those services is subject to their terms, policies, permissions, review processes, rate limits, and availability. We are not responsible for third-party platform changes, outages, account actions, or permission decisions.",
				],
			},
			{
				title: "Subscriptions and Payment",
				body: [
					"If paid plans are offered, fees, billing periods, renewal terms, and included usage will be shown at checkout or in the app. Unless stated otherwise, subscriptions renew until canceled. Taxes may apply. Payments may be processed by third-party providers.",
				],
			},
			{
				title: "Beta Features",
				body: [
					"We may offer previews, beta features, templates, or experimental integrations. These may be changed, limited, or discontinued at any time and may be less reliable than generally available features.",
				],
			},
			{
				title: "Suspension and Termination",
				body: [
					"You may stop using CommentVia at any time. We may suspend or terminate access if you violate these Terms, create security or legal risk, fail to pay amounts owed, or use the service in a way that may harm users, platforms, or CommentVia.",
				],
			},
			{
				title: "Disclaimers",
				body: [
					"CommentVia is provided on an “as is” and “as available” basis. We do not guarantee uninterrupted availability, specific sales outcomes, platform approval, message delivery, or error-free operation.",
				],
			},
			{
				title: "Limitation of Liability",
				body: [
					"To the maximum extent permitted by law, CommentVia will not be liable for indirect, incidental, special, consequential, exemplary, or punitive damages, or for lost profits, revenue, goodwill, data, or business opportunities. Our aggregate liability for claims relating to the service is limited to the amounts you paid to CommentVia for the service in the 12 months before the claim.",
				],
			},
			{
				title: "Changes and Contact",
				body: [
					"We may update these Terms as the service changes. Continued use after updates means you accept the revised Terms. Contact khanhduyvt0101@gmail.com with questions about these Terms.",
				],
			},
		],
	},
	"data-deletion": {
		title: "Data Deletion Instructions",
		description:
			"How to request deletion of CommentVia account, Meta, Instagram, Facebook, and Google connection data.",
		lastUpdated: "December 15, 2026",
		intro: [
			"You can request deletion of your CommentVia account data and connected platform data at any time.",
			"This page is provided for Meta App Review, Google OAuth verification, and users who want to remove data associated with connected Instagram, Facebook, or Google accounts.",
		],
		sections: [
			{
				title: "Delete It Yourself",
				items: [
					"Disconnect: in CommentVia, open Connections and disconnect the account. We delete its access token at once and stop processing new comments.",
					"Remove CommentVia from Instagram: in Instagram, go to Settings → Apps and websites and remove CommentVia. Instagram notifies us and we delete your token and all Instagram data linked to that account.",
					"To delete everything, including your CommentVia account, follow “How to Request Deletion” below.",
				],
			},
			{
				title: "How to Request Deletion",
				items: [
					"Email khanhduyvt0101@gmail.com from the email address associated with your CommentVia account.",
					"Use the subject line: CommentVia data deletion request.",
					"Tell us whether you want to delete only connected platform data or your full CommentVia account.",
				],
			},
			{
				title: "What We Delete",
				items: [
					"Account profile information, workspace preferences, sessions, and authentication records where legally permitted.",
					"Connected Instagram, Facebook, and Google account identifiers and tokens stored by CommentVia.",
					"Automation rules, post URLs, keywords, public replies, DM link destinations, and related analytics associated with your workspace.",
				],
			},
			{
				title: "If You Commented on a Creator's Post",
				body: [
					"If you commented on the post of a creator who uses CommentVia and want your comment data removed from CommentVia, email khanhduyvt0101@gmail.com with your Instagram username; we delete it within 30 days. Your comment itself stays on Instagram; only the creator or you can remove it there.",
				],
			},
			{
				title: "Meta Data Deletion Callback",
				body: [
					"When Meta sends a signed data deletion request, CommentVia verifies the request and returns a confirmation code with a status URL. We then remove data associated with the Meta user or connected business account where it exists in our systems.",
				],
			},
			{
				title: "Retention Exceptions",
				body: [
					"We may retain limited records when required for security, fraud prevention, legal compliance, accounting, dispute resolution, or backup recovery. Retained records are deleted or de-identified when no longer needed.",
				],
			},
			{
				title: "Timing",
				body: [
					"We aim to complete deletion requests within 30 days unless a longer period is required by law, security review, or platform verification.",
				],
			},
		],
	},
};
