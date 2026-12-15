/**
 * The fixed texts CommentVia adds to a creator's DMs and replies, in the app's 10 languages (pure, no I/O). The
 * creator's own `dm_message` / reply variants are never translated; only these defaults are. The language is the
 * creator's app language, captured when they save a rule (`dmLanguage` in `keyword_rules.match_options`, read by
 * `ruleMessageLanguage`); anything unknown falls back to English. Quick-reply titles stay within Instagram's
 * 20-character limit.
 */

export const MESSAGE_LANGUAGES = [
	"en",
	"ar",
	"de",
	"es",
	"fr",
	"hi",
	"ja",
	"pt",
	"vi",
	"zh",
] as const;

export type MessageLanguage = (typeof MESSAGE_LANGUAGES)[number];

export type MessageTexts = {
	/** Default public reply under the comment (where the DM landed). */
	publicReply: string;
	/** Free-plan line under the DM; brand and URL stay exact. */
	branding: string;
	/** Inbox Assist tap-first line above the button. */
	tapFirst: string;
	/** Tap-first quick-reply title (<= 20 chars). */
	tapButton: string;
	/** Follow prompt; `{username}` and `{button}` are filled in. */
	followPrompt: string;
	/** Follow-prompt quick-reply title (<= 20 chars). */
	tapAgain: string;
};

const BRAND_URL = "https://commentvia.com/?ref=dm";

export const MESSAGE_TEXTS: Record<MessageLanguage, MessageTexts> = {
	en: {
		publicReply:
			"Sent! If you don't follow me yet, check your message Requests 💌",
		branding: `Sent with CommentVia · ${BRAND_URL}`,
		tapFirst: "Tap below and I'll send you the link 👇",
		tapButton: "Send me the link",
		followPrompt:
			'Follow @{username} first, then tap "{button}" and I\'ll send you the link.',
		tapAgain: "Tap again",
	},
	ar: {
		publicReply:
			"تم الإرسال! إذا كنت لا تتابعني بعد، فتحقق من طلبات الرسائل 💌",
		branding: `أُرسلت عبر CommentVia · ${BRAND_URL}`,
		tapFirst: "اضغط أدناه وسأرسل لك الرابط 👇",
		tapButton: "أرسل لي الرابط",
		followPrompt: "تابع @{username} أولاً، ثم اضغط «{button}» وسأرسل لك الرابط.",
		tapAgain: "اضغط مرة أخرى",
	},
	de: {
		publicReply:
			"Gesendet! Falls du mir noch nicht folgst, schau in deine Nachrichtenanfragen 💌",
		branding: `Gesendet mit CommentVia · ${BRAND_URL}`,
		tapFirst: "Tippe unten und ich schicke dir den Link 👇",
		tapButton: "Link schicken",
		followPrompt:
			"Folge zuerst @{username}, tippe dann auf „{button}“ und ich schicke dir den Link.",
		tapAgain: "Nochmal tippen",
	},
	es: {
		publicReply:
			"¡Enviado! Si aún no me sigues, revisa tus solicitudes de mensajes 💌",
		branding: `Enviado con CommentVia · ${BRAND_URL}`,
		tapFirst: "Toca abajo y te envío el enlace 👇",
		tapButton: "Envíame el enlace",
		followPrompt:
			"Sigue primero a @{username}, luego toca «{button}» y te envío el enlace.",
		tapAgain: "Tocar de nuevo",
	},
	fr: {
		publicReply:
			"Envoyé ! Si tu ne me suis pas encore, regarde tes demandes de messages 💌",
		branding: `Envoyé avec CommentVia · ${BRAND_URL}`,
		tapFirst: "Touche ci-dessous et je t'envoie le lien 👇",
		tapButton: "Envoie-moi le lien",
		followPrompt:
			"Abonne-toi d'abord à @{username}, puis touche « {button} » et je t'envoie le lien.",
		tapAgain: "Toucher à nouveau",
	},
	hi: {
		publicReply:
			"भेज दिया! अगर आप मुझे अभी फ़ॉलो नहीं करते, तो अपनी मैसेज रिक्वेस्ट देखें 💌",
		branding: `CommentVia से भेजा गया · ${BRAND_URL}`,
		tapFirst: "नीचे टैप करें, मैं आपको लिंक भेज दूँगा 👇",
		tapButton: "मुझे लिंक भेजें",
		followPrompt:
			'पहले @{username} को फ़ॉलो करें, फिर "{button}" पर टैप करें और मैं आपको लिंक भेज दूँगा।',
		tapAgain: "फिर से टैप करें",
	},
	ja: {
		publicReply:
			"送信しました！まだフォローしていない方は、メッセージリクエストを確認してください💌",
		branding: `CommentViaで送信 · ${BRAND_URL}`,
		tapFirst: "下をタップするとリンクをお送りします👇",
		tapButton: "リンクを送って",
		followPrompt:
			"まず @{username} をフォローしてから「{button}」をタップしてください。リンクをお送りします。",
		tapAgain: "もう一度タップ",
	},
	pt: {
		publicReply:
			"Enviado! Se você ainda não me segue, confira suas solicitações de mensagem 💌",
		branding: `Enviado com CommentVia · ${BRAND_URL}`,
		tapFirst: "Toque abaixo e eu te envio o link 👇",
		tapButton: "Me envie o link",
		followPrompt:
			'Siga @{username} primeiro, depois toque em "{button}" e eu te envio o link.',
		tapAgain: "Tocar de novo",
	},
	vi: {
		publicReply:
			"Đã gửi! Nếu bạn chưa theo dõi mình, hãy xem mục tin nhắn đang chờ nhé 💌",
		branding: `Gửi bằng CommentVia · ${BRAND_URL}`,
		tapFirst: "Chạm vào bên dưới, mình sẽ gửi link cho bạn 👇",
		tapButton: "Gửi link cho tôi",
		followPrompt:
			'Hãy theo dõi @{username} trước, rồi chạm "{button}", mình sẽ gửi link cho bạn.',
		tapAgain: "Chạm lại",
	},
	zh: {
		publicReply: "已发送！如果你还没关注我，请查看消息请求 💌",
		branding: `通过 CommentVia 发送 · ${BRAND_URL}`,
		tapFirst: "点击下方，我会把链接发给你 👇",
		tapButton: "把链接发给我",
		followPrompt:
			"请先关注 @{username}，然后点击“{button}”，我会把链接发给你。",
		tapAgain: "再点一次",
	},
};

const isMessageLanguage = (value: string): value is MessageLanguage =>
	(MESSAGE_LANGUAGES as readonly string[]).includes(value);

/** One BCP 47 tag (`pt-BR`, `zh_Hans`) -> a supported language by its primary subtag, else undefined. */
export const toMessageLanguage = (
	tag: string | null | undefined,
): MessageLanguage | undefined => {
	const primary = tag?.trim().toLowerCase().split(/[-_]/)[0] ?? "";
	return isMessageLanguage(primary) ? primary : undefined;
};

/**
 * The creator's app language from an `Accept-Language` header (the app's api-client sends its UI language there):
 * the first supported tag by `q` weight, else undefined (callers keep what they had, or English).
 */
export const languageFromHeader = (
	header: string | null | undefined,
): MessageLanguage | undefined => {
	const tags = (header ?? "")
		.split(",")
		.map((part, index) => {
			const [tag = "", ...params] = part.trim().split(";");
			const q = params
				.map((param) => param.trim())
				.find((param) => param.startsWith("q="));
			const weight = q ? Number(q.slice(2)) : 1;
			return { tag, weight: Number.isFinite(weight) ? weight : 0, index };
		})
		.filter((entry) => entry.tag && entry.weight > 0)
		.sort((a, b) => b.weight - a.weight || a.index - b.index);
	for (const { tag } of tags) {
		const language = toMessageLanguage(tag);
		if (language) return language;
	}
	return undefined;
};

/** The language a rule's fixed texts are sent in: its saved `dmLanguage`, else English. */
export const ruleMessageLanguage = (rule: {
	matchOptions?: Record<string, unknown> | null;
}): MessageLanguage => {
	const saved = rule.matchOptions?.dmLanguage;
	return (typeof saved === "string" && toMessageLanguage(saved)) || "en";
};

export const textsFor = (language: MessageLanguage | undefined) =>
	MESSAGE_TEXTS[language ?? "en"] ?? MESSAGE_TEXTS.en;
