// Legal text: Meta and Google reviews read these pages; change wording only on purpose, URLs never move.
import type { LegalDocuments } from "./types";

export const es: LegalDocuments = {
	privacy: {
		title: "Política de privacidad",
		description:
			"Cómo CommentVia recopila, usa, comparte, conserva y protege la información del sitio web y la app de CommentVia.",
		lastUpdated: "15 de diciembre de 2026",
		intro: [
			"Esta Política de privacidad explica cómo CommentVia recopila y usa información cuando visitas nuestro sitio web, creas una cuenta, conectas flujos de trabajo de comercio para creadores o usas nuestras herramientas de automatización de comentarios a DM.",
			"Redactamos este aviso para explicar con claridad las categorías de información que tratamos, los motivos por los que la usamos, los servicios en los que nos apoyamos y las opciones disponibles para ti.",
		],
		sections: [
			{
				title: "Información que recopilamos",
				items: [
					"Información de la cuenta, como tu nombre, dirección de correo electrónico, datos de autenticación de contraseña, imagen de perfil y preferencias del espacio de trabajo.",
					"Información de cuentas conectadas, como identificadores de cuentas de Google, Facebook e Instagram, datos del perfil, tokens de acceso, permisos concedidos, vencimiento de tokens y estado de conexión.",
					"Información de flujos de trabajo de creadores, como identificadores de cuentas de Instagram que conectas, URLs de publicaciones o Reel, palabras clave, texto de respuesta pública, destinos de enlaces de DM, estado de reglas y analíticas de entrega.",
					"Información de uso y del dispositivo, como datos de registro, tipo de navegador, región aproximada, páginas vistas, interacciones con funciones, eventos de diagnóstico e identificadores de cookies o tecnologías similares.",
					"Información de pagos y suscripciones, si los planes de pago están habilitados, como plan, estado de facturación, facturas y referencias del procesador de pagos. No almacenamos números completos de tarjetas.",
					"Comunicaciones de soporte, como los mensajes que nos envías, los archivos adjuntos que decides proporcionar y el contexto relacionado para la resolución de problemas.",
				],
			},
			{
				title: "Datos de Instagram",
				body: [
					"Cuando conectas una cuenta profesional de Instagram, CommentVia usa la API oficial de Instagram con los permisos que apruebas en la propia pantalla de consentimiento de Instagram. Solo recopilamos lo que necesitan tus reglas de palabras clave.",
				],
				items: [
					"Tu cuenta de Instagram: ID de la cuenta, nombre de usuario, foto de perfil, tipo de cuenta, los permisos que concediste y un token de acceso con su fecha de caducidad. El token se cifra antes de guardarse y nunca se muestra a nadie.",
					"Tus publicaciones: IDs, miniaturas y enlaces de tus publicaciones y Reels recientes, para que puedas elegir a qué publicación se aplica una regla.",
					"Comentarios en tus publicaciones: cuando alguien comenta en tu publicación, Instagram nos envía el ID del comentario, el texto del comentario, el ID de la publicación, la hora, y el ID con ámbito de Instagram y el nombre de usuario de quien comenta. Comparamos el comentario con tus reglas.",
					"Mensajes que enviamos por ti: la respuesta privada y la respuesta pública enviadas para un comentario que coincide, sus IDs de mensaje, el estado de entrega y si la persona respondió o abrió el enlace.",
					"No leemos tus otras conversaciones de Instagram, no recopilamos perfiles de quienes comentan más allá de su nombre de usuario y su ID con ámbito de Instagram, y nunca enviamos mensajes a nadie que no haya comentado tu palabra clave.",
				],
			},
			{
				title: "Cómo usamos los datos de Instagram",
				body: [
					"Usamos los datos de Instagram solo para ejecutar las reglas que creas: para encontrar comentarios que coinciden, enviar la única respuesta privada que Instagram permite por comentario, publicar tu respuesta pública y mostrarte qué pasó en tu Delivery Trail y tus estadísticas. No los vendemos, no los usamos para publicidad, no creamos perfiles de las personas que comentan, no los combinamos con datos de otras fuentes y no los usamos para entrenar modelos de IA. Solo los compartimos con Instagram (para enviar tus respuestas) y con proveedores de servicios que operan CommentVia para nosotros bajo condiciones de confidencialidad y protección de datos.",
				],
			},
			{
				title: "Cuánto tiempo conservamos los datos de Instagram",
				items: [
					"Las filas del Delivery Trail (comentario, autor, estado) se ven durante 7 días en el plan Gratis y 90 días en Pro. Todo comentario y registro de entrega se elimina de forma permanente 90 días después del comentario, sea cual sea tu plan.",
					"Los comentarios que esperan una mejora de plan («retenidos») caducan a los 7 días, porque Instagram no permite una respuesta privada después de ese plazo.",
					"Tu token de acceso se conserva mientras la cuenta está conectada y se elimina en cuanto la desconectas.",
					"Pueden conservarse recuentos sin datos personales (por ejemplo, «120 comentarios coincidieron en marzo») para tus estadísticas.",
				],
			},
			{
				title: "Desconectar y eliminar los datos de Instagram",
				items: [
					"Desconecta en CommentVia → Conexiones: eliminamos el token de acceso de inmediato y dejamos de procesar comentarios nuevos. Tus reglas y tu Trail se mantienen hasta que los elimines o alcancen el límite de 90 días.",
					"Quita CommentVia de Instagram (Instagram → Configuración → Apps y sitios web): Instagram nos avisa y eliminamos tu token y todos los datos de Instagram vinculados a esa cuenta, y damos a Instagram un código de confirmación de la solicitud.",
					"Eliminar todo: sigue las [instrucciones de eliminación de datos](https://commentvia.com/es/data-deletion/) o escribe a khanhduyvt0101@gmail.com. Completamos la eliminación en 30 días; las copias de seguridad se sobrescriben en su ciclo normal.",
					"Si comentaste en la publicación de un creador y quieres que se eliminen de CommentVia los datos de tu comentario, escribe a khanhduyvt0101@gmail.com con tu nombre de usuario de Instagram; los eliminamos en 30 días. Tu comentario sigue en Instagram; solo el creador o tú pueden quitarlo allí.",
				],
			},
			{
				title: "Cómo usamos la información",
				items: [
					"Proporcionar, proteger y mantener el servicio de CommentVia.",
					"Crear y gestionar cuentas, sesiones, espacios de trabajo, reglas, integraciones y solicitudes de soporte.",
					"Autenticar usuarios con Google o Facebook cuando eliges iniciar sesión con redes sociales.",
					"Enviar enlaces solicitados, mostrar vistas previas, medir el rendimiento de las reglas y mejorar los flujos de trabajo de creadores.",
					"Prevenir abusos, solucionar errores, aplicar nuestros Términos y proteger a los usuarios y el servicio.",
					"Enviar comunicaciones de servicio, seguridad, facturación y producto.",
					"Cumplir obligaciones legales, fiscales, contables, de plataformas y regulatorias.",
				],
			},
			{
				title: "Cómo compartimos la información",
				body: [
					"No vendemos información personal. Compartimos información solo cuando es necesario para operar CommentVia, seguir tus instrucciones, cumplir la ley o proteger derechos y la seguridad.",
				],
				items: [
					"Proveedores de servicios que alojan infraestructura, procesan autenticación, analíticas, facturación, soporte, correo electrónico, registros y operaciones de seguridad.",
					"Proveedores de integraciones, incluidos Google, Meta, Facebook e Instagram, cuando conectas cuentas, inicias sesión o configuras flujos de trabajo que dependen de los servicios de esas plataformas.",
					"Asesores profesionales, autoridades o contrapartes cuando sea razonablemente necesario para el cumplimiento legal, la seguridad, transferencias empresariales o la resolución de disputas.",
				],
			},
			{
				title: "Cookies y tecnologías similares",
				body: [
					"Usamos cookies y tecnologías similares para autenticación, seguridad, preferencias, analíticas y diagnósticos del producto. Puedes controlar las cookies desde tu navegador, pero desactivar algunas cookies puede impedir que la app funcione correctamente.",
					"Las analíticas del producto y los diagnósticos de errores (páginas vistas, eventos de funciones, errores y rendimiento) se recopilan solo en nuestro sitio web y app de producción y los procesa nuestro propio servicio de analítica. No usamos herramientas de analítica, publicidad ni grabación de sesiones de terceros, no almacenamos tu dirección IP y respetamos la opción Do Not Track de tu navegador.",
				],
			},
			{
				title: "Chat en vivo",
				body: [
					"El chat de este sitio web y de la app de CommentVia no envía nada hasta que escribes en él. Cuando lo haces, tus mensajes, la dirección de correo electrónico que indiques y los archivos, fotos o mensajes de voz que adjuntes se guardan en el servicio de soporte de CommentVia; los archivos adjuntos se guardan con nuestro proveedor de almacenamiento de archivos. Para responder rápido, el texto de tus mensajes se envía a un proveedor de modelos de IA, cuyo modelo redacta un borrador o una respuesta a partir de la documentación pública de CommentVia; las preguntas que no puede responder pasan al desarrollador, que puede leer todas las conversaciones. Los chats no se comparten con nadie más y no se usan para analítica ni publicidad. Las conversaciones y los archivos adjuntos se conservan hasta que nos pidas eliminarlos (no hay eliminación automática; la única copia de seguridad del servicio de soporte se reemplaza cada noche). El chat guarda un identificador de sesión en las cookies y el almacenamiento local de este navegador para que tu conversación continúe cuando vuelvas; la sesión termina tras 180 días sin uso. Para eliminar una conversación, pídelo en el chat o escribe a khanhduyvt0101@gmail.com. El software del chat es de código abierto bajo la licencia AGPL-3.0; su código fuente está disponible en [support.khanhduy.com](https://support.khanhduy.com/static/public/licenses.html).",
				],
			},
			{
				title: "Conservación",
				body: [
					"Conservamos la información durante el tiempo necesario para proporcionar el servicio, cumplir obligaciones legales, resolver disputas, mantener la seguridad y hacer cumplir acuerdos. Cuando la información deja de ser necesaria, la eliminamos, la desidentificamos o la agregamos cuando sea práctico.",
					"Los datos de Instagram siguen los plazos específicos de «Cuánto tiempo conservamos los datos de Instagram» más arriba.",
				],
			},
			{
				title: "Seguridad",
				body: [
					"Usamos medidas de protección administrativas, técnicas y organizativas diseñadas para proteger la información. Ningún servicio de internet puede garantizar una seguridad perfecta, así que usa una contraseña segura, protege tus dispositivos y contáctanos si crees que tu cuenta está en riesgo.",
				],
			},
			{
				title: "Tus opciones y derechos",
				items: [
					"Puedes acceder, actualizar, exportar o eliminar determinada información de la cuenta a través de la app o contactándonos.",
					"Según tu ubicación, puedes tener derechos a conocer, acceder, corregir, eliminar, restringir, oponerte, portar o excluirte de determinados tratamientos.",
					"Los residentes de California pueden solicitar información sobre las categorías de información personal recopilada, las fuentes, los fines y las divulgaciones, y pueden solicitar la corrección o eliminación cuando corresponda.",
					"Los usuarios del Espacio Económico Europeo, Reino Unido y regiones similares también pueden tener derechos relacionados con las bases legales, reclamaciones ante autoridades supervisoras y transferencias internacionales.",
					"Datos de Instagram: consulta «Desconectar y eliminar los datos de Instagram» más arriba.",
				],
			},
			{
				title: "Transferencias internacionales",
				body: [
					"CommentVia puede tratar información en países distintos al país donde vives. Cuando sea necesario, usamos salvaguardas adecuadas para las transferencias internacionales.",
				],
			},
			{
				title: "Menores",
				body: [
					"CommentVia no está dirigido a menores de 13 años y no recopilamos de forma consciente información personal de menores. Si crees que un menor proporcionó información, contáctanos para que podamos tomar las medidas adecuadas.",
				],
			},
			{
				title: "Cambios y contacto",
				body: [
					"Podemos actualizar esta Política de privacidad a medida que el servicio cambie. Si los cambios son sustanciales, tomaremos medidas razonables para notificar a los usuarios. Contacta con khanhduyvt0101@gmail.com si tienes solicitudes o preguntas sobre privacidad.",
				],
			},
		],
	},
	terms: {
		title: "Términos del servicio",
		description:
			"Las reglas para usar CommentVia, incluidas cuentas, uso aceptable, suscripciones, integraciones, contenido y responsabilidad.",
		lastUpdated: "28 de junio de 2026",
		intro: [
			"Estos Términos del servicio rigen tu acceso y uso de CommentVia. Al crear una cuenta, conectar integraciones o usar el servicio, aceptas estos Términos.",
			"Si usas CommentVia para una empresa o cliente, confirmas que tienes autoridad para aceptar estos Términos en nombre de esa organización.",
		],
		sections: [
			{
				title: "El servicio",
				body: [
					"CommentVia proporciona herramientas para que creadores y empresas configuren flujos de trabajo de comentarios de Instagram a DM, gestionen reglas de palabras clave, previsualicen respuestas y revisen analíticas de rendimiento. Las funciones pueden cambiar a medida que mejoramos el servicio o respondemos a requisitos de la plataforma.",
				],
			},
			{
				title: "Cuentas y seguridad",
				items: [
					"Debes proporcionar información de cuenta precisa y mantenerla actualizada.",
					"Eres responsable de la actividad realizada en tu cuenta y de proteger contraseñas, sesiones y cuentas conectadas.",
					"Debes notificarnos de inmediato si sospechas de acceso no autorizado o uso indebido.",
				],
			},
			{
				title: "Tu contenido y datos",
				body: [
					"Conservas la propiedad del contenido y los datos que envías a CommentVia, incluido el texto de reglas, enlaces, palabras clave, configuración de cuenta y datos de flujos de trabajo conectados. Concedes a CommentVia los derechos necesarios para alojar, procesar, transmitir, mostrar y usar ese contenido con el fin de prestar y mejorar el servicio.",
				],
			},
			{
				title: "Uso aceptable",
				items: [
					"No uses CommentVia para spam, mensajes engañosos, promociones ilícitas, acoso o contenido que infrinja las normas de la plataforma.",
					"No realices ingeniería inversa, sobrecargues, extraigas datos, interrumpas ni eludas los controles de seguridad del servicio.",
					"No subas código malicioso ni uses CommentVia para transmitir material dañino, infractor o ilegal.",
					"No tergiverses tu identidad, permisos, productos, precios o afiliaciones.",
				],
			},
			{
				title: "Instagram y plataformas de terceros",
				body: [
					"CommentVia depende de servicios de terceros como Meta e Instagram. Tu uso de esos servicios está sujeto a sus términos, políticas, permisos, procesos de revisión, límites de tasa y disponibilidad. No somos responsables de cambios en plataformas de terceros, interrupciones, acciones sobre cuentas ni decisiones de permisos.",
				],
			},
			{
				title: "Suscripciones y pago",
				body: [
					"Si se ofrecen planes de pago, las tarifas, periodos de facturación, términos de renovación y uso incluido se mostrarán al finalizar la compra o en la app. Salvo que se indique lo contrario, las suscripciones se renuevan hasta que se cancelen. Pueden aplicarse impuestos. Los pagos pueden ser procesados por proveedores externos.",
				],
			},
			{
				title: "Funciones beta",
				body: [
					"Podemos ofrecer vistas previas, funciones beta, plantillas o integraciones experimentales. Estas pueden modificarse, limitarse o descontinuarse en cualquier momento y pueden ser menos fiables que las funciones disponibles de forma general.",
				],
			},
			{
				title: "Suspensión y terminación",
				body: [
					"Puedes dejar de usar CommentVia en cualquier momento. Podemos suspender o terminar el acceso si infringes estos Términos, generas riesgos de seguridad o legales, no pagas los importes adeudados o usas el servicio de una forma que pueda perjudicar a usuarios, plataformas o CommentVia.",
				],
			},
			{
				title: "Descargos de responsabilidad",
				body: [
					"CommentVia se proporciona “tal cual” y “según disponibilidad”. No garantizamos disponibilidad ininterrumpida, resultados de ventas específicos, aprobación de la plataforma, entrega de mensajes ni funcionamiento libre de errores.",
				],
			},
			{
				title: "Limitación de responsabilidad",
				body: [
					"En la máxima medida permitida por la ley, CommentVia no será responsable de daños indirectos, incidentales, especiales, consecuentes, ejemplares o punitivos, ni de pérdida de beneficios, ingresos, fondo de comercio, datos u oportunidades de negocio. Nuestra responsabilidad total por reclamaciones relacionadas con el servicio se limita a los importes que pagaste a CommentVia por el servicio en los 12 meses anteriores a la reclamación.",
				],
			},
			{
				title: "Cambios y contacto",
				body: [
					"Podemos actualizar estos Términos a medida que cambie el servicio. El uso continuado después de las actualizaciones significa que aceptas los Términos revisados. Contacta con khanhduyvt0101@gmail.com si tienes preguntas sobre estos Términos.",
				],
			},
		],
	},
	"data-deletion": {
		title: "Instrucciones para la eliminación de datos",
		description:
			"Cómo solicitar la eliminación de datos de cuenta de CommentVia y datos de conexión de Meta, Instagram, Facebook y Google.",
		lastUpdated: "15 de diciembre de 2026",
		intro: [
			"Puedes solicitar la eliminación de los datos de tu cuenta de CommentVia y de los datos de plataformas conectadas en cualquier momento.",
			"Esta página se proporciona para la revisión de aplicaciones de Meta, la verificación OAuth de Google y los usuarios que quieran eliminar datos asociados con cuentas conectadas de Instagram, Facebook o Google.",
		],
		sections: [
			{
				title: "Elimínalos tú mismo",
				items: [
					"Desconectar: en CommentVia, abre Conexiones y desconecta la cuenta. Eliminamos su token de acceso de inmediato y dejamos de procesar comentarios nuevos.",
					"Quitar CommentVia de Instagram: en Instagram, ve a Configuración → Apps y sitios web y quita CommentVia. Instagram nos avisa y eliminamos tu token y todos los datos de Instagram vinculados a esa cuenta.",
					"Para eliminarlo todo, incluida tu cuenta de CommentVia, sigue «Cómo solicitar la eliminación» más abajo.",
				],
			},
			{
				title: "Cómo solicitar la eliminación",
				items: [
					"Envía un correo a khanhduyvt0101@gmail.com desde la dirección de correo electrónico asociada con tu cuenta de CommentVia.",
					"Usa el asunto: Solicitud de eliminación de datos de CommentVia.",
					"Indícanos si quieres eliminar solo los datos de plataformas conectadas o tu cuenta de CommentVia completa.",
				],
			},
			{
				title: "Qué eliminamos",
				items: [
					"Información del perfil de cuenta, preferencias del espacio de trabajo, sesiones y registros de autenticación cuando la ley lo permita.",
					"Identificadores y tokens de cuentas conectadas de Instagram, Facebook y Google almacenados por CommentVia.",
					"Reglas de automatización, URL de publicaciones, palabras clave, respuestas públicas, destinos de enlaces de DM y analíticas relacionadas asociadas con tu espacio de trabajo.",
				],
			},
			{
				title: "Si comentaste en la publicación de un creador",
				body: [
					"Si comentaste en la publicación de un creador que usa CommentVia y quieres que se eliminen de CommentVia los datos de tu comentario, escribe a khanhduyvt0101@gmail.com con tu nombre de usuario de Instagram; los eliminamos en 30 días. Tu comentario sigue en Instagram; solo el creador o tú pueden quitarlo allí.",
				],
			},
			{
				title: "Callback de eliminación de datos de Meta",
				body: [
					"Cuando Meta envía una solicitud firmada de eliminación de datos, CommentVia verifica la solicitud y devuelve un código de confirmación con una URL de estado. Luego eliminamos los datos asociados con el usuario de Meta o la cuenta empresarial conectada cuando existan en nuestros sistemas.",
				],
			},
			{
				title: "Excepciones de retención",
				body: [
					"Podemos conservar registros limitados cuando sea necesario por seguridad, prevención de fraude, cumplimiento legal, contabilidad, resolución de disputas o recuperación de copias de seguridad. Los registros conservados se eliminan o se desidentifican cuando ya no son necesarios.",
				],
			},
			{
				title: "Plazos",
				body: [
					"Nuestro objetivo es completar las solicitudes de eliminación en un plazo de 30 días, salvo que la ley, una revisión de seguridad o la verificación de la plataforma requieran un periodo más largo.",
				],
			},
		],
	},
};
