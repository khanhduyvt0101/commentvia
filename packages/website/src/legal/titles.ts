import type { Language } from "../i18n";
import type { LegalPage } from "./types";

/** Legal page titles for links and <title>: the documents' own titles (they load per language; a test keeps them equal). */
export const legalTitles: Record<Language, Record<LegalPage, string>> = {
	ar: {
		privacy: "سياسة الخصوصية",
		terms: "شروط الخدمة",
		"data-deletion": "تعليمات حذف البيانات",
	},
	de: {
		privacy: "Datenschutzerklärung",
		terms: "Nutzungsbedingungen",
		"data-deletion": "Anweisungen zur Datenlöschung",
	},
	en: {
		privacy: "Privacy Policy",
		terms: "Terms of Service",
		"data-deletion": "Data Deletion Instructions",
	},
	es: {
		privacy: "Política de privacidad",
		terms: "Términos del servicio",
		"data-deletion": "Instrucciones para la eliminación de datos",
	},
	fr: {
		privacy: "Politique de confidentialité",
		terms: "Conditions d’utilisation",
		"data-deletion": "Instructions de suppression des données",
	},
	hi: {
		privacy: "गोपनीयता नीति",
		terms: "सेवा की शर्तें",
		"data-deletion": "डेटा हटाने के निर्देश",
	},
	ja: {
		privacy: "プライバシーポリシー",
		terms: "利用規約",
		"data-deletion": "データ削除手順",
	},
	pt: {
		privacy: "Política de Privacidade",
		terms: "Termos de Serviço",
		"data-deletion": "Instruções para exclusão de dados",
	},
	vi: {
		privacy: "Chính sách quyền riêng tư",
		terms: "Điều khoản dịch vụ",
		"data-deletion": "Hướng dẫn xóa dữ liệu",
	},
	zh: {
		privacy: "隐私政策",
		terms: "服务条款",
		"data-deletion": "数据删除说明",
	},
};

export const legalDescriptions: Record<Language, Record<LegalPage, string>> = {
	ar: {
		privacy:
			"كيف تجمع CommentVia المعلومات وتستخدمها وتشاركها وتحميها عبر الموقع والتطبيق.",
		terms:
			"قواعد استخدام CommentVia، بما في ذلك الحسابات والتكاملات والمحتوى والمسؤولية.",
		"data-deletion":
			"كيفية طلب حذف بيانات حساب CommentVia وبيانات اتصال Meta وInstagram وFacebook وGoogle.",
	},
	de: {
		privacy:
			"Wie CommentVia Informationen fuer Website und App erhebt, nutzt, teilt, speichert und schuetzt.",
		terms:
			"Die Regeln fuer die Nutzung von CommentVia, inklusive Konten, Integrationen, Inhalte und Haftung.",
		"data-deletion":
			"So forderst du die Loeschung von CommentVia-Konto- und Verbindungsdaten fuer Meta, Instagram, Facebook und Google an.",
	},
	en: {
		privacy:
			"How CommentVia collects, uses, shares, retains, and protects information for the CommentVia website and app.",
		terms:
			"The rules for using CommentVia, including accounts, acceptable use, subscriptions, integrations, content, and liability.",
		"data-deletion":
			"How to request deletion of CommentVia account, Meta, Instagram, Facebook, and Google connection data.",
	},
	es: {
		privacy:
			"Cómo CommentVia recopila, usa, comparte, conserva y protege la información del sitio web y la app.",
		terms:
			"Las reglas para usar CommentVia, incluidas cuentas, integraciones, contenido y responsabilidad.",
		"data-deletion":
			"Cómo solicitar la eliminación de datos de CommentVia y conexiones de Meta, Instagram, Facebook y Google.",
	},
	fr: {
		privacy:
			"Comment CommentVia collecte, utilise, partage, conserve et protège les informations du site et de l'application.",
		terms:
			"Les règles d'utilisation de CommentVia, y compris les comptes, intégrations, contenus et responsabilités.",
		"data-deletion":
			"Comment demander la suppression des données CommentVia, Meta, Instagram, Facebook et Google.",
	},
	hi: {
		privacy:
			"CommentVia वेबसाइट और ऐप के लिए जानकारी कैसे एकत्र, उपयोग, साझा, संग्रहित और सुरक्षित करता है।",
		terms:
			"CommentVia उपयोग करने के नियम, जिनमें खाते, integrations, content और liability शामिल हैं।",
		"data-deletion":
			"CommentVia खाते और Meta, Instagram, Facebook, Google connection data हटाने का अनुरोध कैसे करें।",
	},
	ja: {
		privacy:
			"CommentViaのウェブサイトとアプリで情報を収集、利用、共有、保持、保護する方法。",
		terms: "アカウント、連携、コンテンツ、責任を含むCommentViaの利用ルール。",
		"data-deletion":
			"CommentViaアカウントとMeta、Instagram、Facebook、Google連携データの削除を依頼する方法。",
	},
	pt: {
		privacy:
			"Como a CommentVia recolhe, utiliza, partilha, conserva e protege informações no site e na app.",
		terms:
			"As regras de utilização da CommentVia, incluindo contas, integrações, conteúdo e responsabilidade.",
		"data-deletion":
			"Como pedir a eliminação de dados da conta CommentVia e ligações Meta, Instagram, Facebook e Google.",
	},
	vi: {
		privacy:
			"Cách CommentVia thu thập, sử dụng, chia sẻ, lưu giữ và bảo vệ thông tin cho website và ứng dụng.",
		terms:
			"Các quy định sử dụng CommentVia, bao gồm tài khoản, tích hợp, nội dung và trách nhiệm pháp lý.",
		"data-deletion":
			"Cách yêu cầu xóa tài khoản CommentVia và dữ liệu kết nối Meta, Instagram, Facebook, Google.",
	},
	zh: {
		privacy: "CommentVia 如何为网站和应用收集、使用、共享、保留和保护信息。",
		terms: "使用 CommentVia 的规则，包括账户、集成、内容和责任。",
		"data-deletion":
			"如何请求删除 CommentVia 账户以及 Meta、Instagram、Facebook 和 Google 连接数据。",
	},
};
