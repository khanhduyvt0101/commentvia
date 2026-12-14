// Legal text: Meta and Google reviews read these pages; change wording only on purpose, URLs never move.
import type { LegalDocuments } from "./types";

export const pt: LegalDocuments = {
	privacy: {
		title: "Política de Privacidade",
		description:
			"Como o CommentVia coleta, usa, compartilha, retém e protege informações no site e no app do CommentVia.",
		lastUpdated: "15 de dezembro de 2026",
		intro: [
			"Esta Política de Privacidade explica como o CommentVia coleta e usa informações quando você visita nosso site, cria uma conta, conecta fluxos de trabalho de creator-commerce ou usa nossas ferramentas de automação de comentários para DM.",
			"Escrevemos este aviso para explicar com clareza as categorias de informações que tratamos, os motivos pelos quais as usamos, os serviços dos quais dependemos e as opções disponíveis para você.",
		],
		sections: [
			{
				title: "Informações que coletamos",
				items: [
					"Informações da conta, como seu nome, endereço de email, dados de autenticação por senha, imagem de perfil e preferências do workspace.",
					"Informações de contas conectadas, como identificadores de contas Google, Facebook e Instagram, detalhes de perfil, tokens de acesso, escopos concedidos, expiração de tokens e status da conexão.",
					"Informações de fluxos de trabalho de criadores, como identificadores de contas Instagram que você conecta, URLs de posts ou Reel, palavras-chave, texto de resposta pública, destinos de links por DM, status de regras e análises de entrega.",
					"Informações de uso e dispositivo, como dados de log, tipo de navegador, região aproximada, páginas visualizadas, interações com recursos, eventos de diagnóstico e identificadores de cookies ou tecnologias semelhantes.",
					"Informações de pagamento e assinatura, se planos pagos estiverem habilitados, como plano, status de cobrança, faturas e referências do processador de pagamentos. Não armazenamos números completos de cartão.",
					"Comunicações de suporte, como mensagens que você nos envia, anexos que decide fornecer e contexto relacionado à solução de problemas.",
				],
			},
			{
				title: "Dados do Instagram",
				body: [
					"Quando você conecta uma conta profissional do Instagram, o CommentVia usa a API oficial do Instagram com as permissões que você aprova na própria tela de consentimento do Instagram. Coletamos apenas o que as suas regras de palavras-chave precisam.",
				],
				items: [
					"A sua conta do Instagram: ID da conta, nome de usuário, foto de perfil, tipo de conta, as permissões concedidas e um token de acesso com a data de expiração. O token é criptografado antes de ser armazenado e nunca é mostrado a ninguém.",
					"As suas publicações: IDs, miniaturas e links das suas publicações e Reels recentes, para você escolher a qual publicação uma regra se aplica.",
					"Comentários nas suas publicações: quando alguém comenta na sua publicação, o Instagram nos envia o ID do comentário, o texto, o ID da publicação, o horário, e o ID com escopo do Instagram e o nome de usuário de quem comentou. Comparamos o comentário com as suas regras.",
					"Mensagens que enviamos por você: a resposta privada e a resposta pública enviadas para um comentário correspondente, os IDs das mensagens, o status de entrega e se a pessoa respondeu ou abriu o link.",
					"Não lemos as suas outras conversas do Instagram, não coletamos perfis de quem comenta além do nome de usuário e do ID com escopo do Instagram, e nunca enviamos mensagem a quem não comentou a sua palavra-chave.",
				],
			},
			{
				title: "Como usamos os dados do Instagram",
				body: [
					"Usamos os dados do Instagram apenas para executar as regras que você cria: encontrar comentários correspondentes, enviar a única resposta privada que o Instagram permite por comentário, publicar a sua resposta pública e mostrar o que aconteceu no seu Delivery Trail e nas suas estatísticas. Não os vendemos, não os usamos para publicidade, não criamos perfis de quem comenta, não os combinamos com dados de outras fontes e não os usamos para treinar modelos de IA. Compartilhamos apenas com o Instagram (para enviar as suas respostas) e com prestadores de serviço que operam o CommentVia para nós sob termos de confidencialidade e proteção de dados.",
				],
			},
			{
				title: "Por quanto tempo mantemos os dados do Instagram",
				items: [
					"As linhas do Delivery Trail (comentário, autor, status) ficam visíveis por 7 dias no plano Grátis e 90 dias no Pro. Todo comentário e registro de entrega é excluído permanentemente 90 dias após o comentário, seja qual for o seu plano.",
					'Comentários aguardando upgrade ("retidos") expiram após 7 dias, porque o Instagram não permite resposta privada depois disso.',
					"O seu token de acesso é mantido enquanto a conta estiver conectada e excluído assim que você desconectar.",
					'Contagens sem dados pessoais (por exemplo, "120 comentários correspondentes em março") podem ser mantidas para as suas estatísticas.',
				],
			},
			{
				title: "Desconectar e excluir os dados do Instagram",
				items: [
					"Desconecte em CommentVia → Conexões: excluímos o token de acesso na hora e paramos de processar novos comentários. As suas regras e o seu Trail ficam até você excluí-los ou até atingirem o limite de 90 dias.",
					"Remova o CommentVia do Instagram (Instagram → Configurações → Apps e sites): o Instagram nos avisa e excluímos o seu token e todos os dados do Instagram vinculados a essa conta, e damos ao Instagram um código de confirmação da solicitação.",
					"Excluir tudo: siga as [instruções de exclusão de dados](https://commentvia.com/pt/data-deletion/) ou envie um e-mail para khanhduyvt0101@gmail.com. Concluímos a exclusão em até 30 dias; os backups são sobrescritos no ciclo normal.",
					"Se você comentou na publicação de um criador e quer que os dados do seu comentário sejam removidos do CommentVia, envie um e-mail para khanhduyvt0101@gmail.com com o seu nome de usuário do Instagram; excluímos em até 30 dias. O seu comentário continua no Instagram; só o criador ou você podem removê-lo lá.",
				],
			},
			{
				title: "Como usamos as informações",
				items: [
					"Fornecer, proteger e manter o serviço CommentVia.",
					"Criar e gerenciar contas, sessões, workspaces, regras, integrações e solicitações de suporte.",
					"Autenticar usuários com Google ou Facebook quando você escolher o login social.",
					"Enviar links solicitados, exibir prévias, medir o desempenho das regras e melhorar os fluxos de trabalho dos criadores.",
					"Prevenir abusos, solucionar erros, aplicar nossos Termos e proteger os usuários e o serviço.",
					"Enviar comunicações de serviço, segurança, cobrança e produto.",
					"Cumprir obrigações legais, fiscais, contábeis, de plataforma e regulatórias.",
				],
			},
			{
				title: "Como compartilhamos informações",
				body: [
					"Não vendemos informações pessoais. Compartilhamos informações apenas quando necessário para operar o CommentVia, seguir suas instruções, cumprir a lei ou proteger direitos e a segurança.",
				],
				items: [
					"Prestadores de serviços que hospedam infraestrutura, processam autenticação, analytics, cobrança, suporte, email, logs e operações de segurança.",
					"Provedores de integração, incluindo Google, Meta, Facebook e Instagram, quando você conecta contas, faz login ou configura fluxos de trabalho que dependem dos serviços dessas plataformas.",
					"Consultores profissionais, autoridades ou contrapartes quando razoavelmente necessário para conformidade legal, segurança, transferências comerciais ou resolução de disputas.",
				],
			},
			{
				title: "Cookies e tecnologias semelhantes",
				body: [
					"Usamos cookies e tecnologias semelhantes para autenticação, segurança, preferências, analytics e diagnósticos de produto. Você pode controlar cookies pelo seu navegador, mas desativar alguns cookies pode impedir que o app funcione corretamente.",
					"As análises do produto e os diagnósticos de erros (páginas vistas, eventos de recursos, erros e desempenho) são coletados apenas no nosso site e app de produção e processados pelo nosso próprio serviço de análise. Não usamos ferramentas de análise, publicidade ou gravação de sessão de terceiros, não armazenamos seu endereço IP e respeitamos a configuração Do Not Track do seu navegador.",
				],
			},
			{
				title: "Chat ao vivo",
				body: [
					"O chat deste site e do app CommentVia não envia nada até você escrever nele. Quando você escreve, suas mensagens, o endereço de e-mail que você informar e quaisquer arquivos, fotos ou mensagens de voz que você anexar são armazenados no sistema de suporte da CommentVia; os anexos são armazenados no nosso provedor de armazenamento de arquivos. Para responder rapidamente, o texto das suas mensagens é enviado a um provedor de modelos de IA, cujo modelo rascunha ou escreve uma resposta com base na documentação pública da CommentVia; as perguntas que ele não consegue responder vão para o desenvolvedor, que pode ler todas as conversas. Os chats não são compartilhados com mais ninguém e não são usados para análises ou publicidade. As conversas e os anexos são mantidos até que você nos peça para excluí-los (não há exclusão automática; a única cópia de backup do sistema de suporte é substituída todas as noites). O chat mantém um identificador de sessão nos cookies e no armazenamento local deste navegador para que sua conversa continue quando você voltar; a sessão termina após 180 dias sem uso. Para excluir uma conversa, peça no chat ou envie um e-mail para khanhduyvt0101@gmail.com. O software do chat é de código aberto sob a licença AGPL-3.0; seu código-fonte está disponível em [support.khanhduy.com](https://support.khanhduy.com/static/public/licenses.html).",
				],
			},
			{
				title: "Retenção",
				body: [
					"Mantemos informações pelo tempo necessário para fornecer o serviço, cumprir obrigações legais, resolver disputas, manter a segurança e aplicar acordos. Quando as informações não são mais necessárias, nós as excluímos, desidentificamos ou agregamos quando viável.",
					"Os dados do Instagram seguem os prazos específicos de “Por quanto tempo mantemos os dados do Instagram” acima.",
				],
			},
			{
				title: "Segurança",
				body: [
					"Usamos salvaguardas administrativas, técnicas e organizacionais projetadas para proteger as informações. Nenhum serviço de internet pode garantir segurança perfeita; portanto, use uma senha forte, proteja seus dispositivos e entre em contato conosco se acreditar que sua conta está em risco.",
				],
			},
			{
				title: "Suas escolhas e direitos",
				items: [
					"Você pode acessar, atualizar, exportar ou excluir determinadas informações da conta pelo app ou entrando em contato conosco.",
					"Dependendo da sua localização, você pode ter direitos de saber, acessar, corrigir, excluir, restringir, se opor, portar ou optar por não participar de determinados tratamentos.",
					"Residentes da Califórnia podem solicitar informações sobre categorias de informações pessoais coletadas, fontes, finalidades, divulgações, e podem solicitar correção ou exclusão quando aplicável.",
					"Usuários do Espaço Econômico Europeu, do Reino Unido e de regiões semelhantes também podem ter direitos relacionados a bases legais, reclamações a autoridades supervisoras e transferências internacionais.",
					"Dados do Instagram: veja “Desconectar e excluir os dados do Instagram” acima.",
				],
			},
			{
				title: "Transferências internacionais",
				body: [
					"O CommentVia pode processar informações em países diferentes daquele em que você mora. Quando exigido, usamos salvaguardas adequadas para transferências internacionais.",
				],
			},
			{
				title: "Crianças",
				body: [
					"O CommentVia não é direcionado a crianças menores de 13 anos, e não coletamos intencionalmente informações pessoais de crianças. Se você acredita que uma criança forneceu informações, entre em contato conosco para que possamos tomar as medidas apropriadas.",
				],
			},
			{
				title: "Alterações e contato",
				body: [
					"Podemos atualizar esta Política de Privacidade conforme o serviço muda. Se as alterações forem relevantes, tomaremos medidas razoáveis para notificar os usuários. Entre em contato pelo email khanhduyvt0101@gmail.com para solicitações ou dúvidas sobre privacidade.",
				],
			},
		],
	},
	terms: {
		title: "Termos de Serviço",
		description:
			"As regras para usar o CommentVia, incluindo contas, uso aceitável, assinaturas, integrações, conteúdo e responsabilidade.",
		lastUpdated: "28 de junho de 2026",
		intro: [
			"Estes Termos de Serviço regem seu acesso e uso do CommentVia. Ao criar uma conta, conectar integrações ou usar o serviço, você concorda com estes Termos.",
			"Se você usa o CommentVia para uma empresa ou cliente, confirma que tem autoridade para aceitar estes Termos em nome dessa organização.",
		],
		sections: [
			{
				title: "O Serviço",
				body: [
					"CommentVia oferece ferramentas para criadores e empresas configurarem fluxos de comentários para DM no Instagram, gerenciarem regras de palavras-chave, pré-visualizarem respostas e analisarem métricas de desempenho. Os recursos podem mudar conforme aprimoramos o serviço ou respondemos a requisitos da plataforma.",
				],
			},
			{
				title: "Contas e segurança",
				items: [
					"Você deve fornecer informações de conta precisas e mantê-las atualizadas.",
					"Você é responsável pela atividade em sua conta e por proteger senhas, sessões e contas conectadas.",
					"Você deve nos notificar imediatamente se suspeitar de acesso não autorizado ou uso indevido.",
				],
			},
			{
				title: "Seu conteúdo e dados",
				body: [
					"Você mantém a propriedade do conteúdo e dos dados que envia ao CommentVia, incluindo texto de regras, links, palavras-chave, configuração de conta e dados de fluxos conectados. Você concede ao CommentVia os direitos necessários para hospedar, processar, transmitir, exibir e usar esse conteúdo para fornecer e melhorar o serviço.",
				],
			},
			{
				title: "Uso aceitável",
				items: [
					"Não use o CommentVia para spam, mensagens enganosas, promoções ilegais, assédio ou conteúdo que viole regras da plataforma.",
					"Não faça engenharia reversa, sobrecarregue, extraia dados, interrompa ou contorne os controles de segurança do serviço.",
					"Não envie código malicioso nem use o CommentVia para transmitir material prejudicial, infrator ou ilegal.",
					"Não deturpe sua identidade, permissões, produtos, preços ou afiliações.",
				],
			},
			{
				title: "Instagram e plataformas de terceiros",
				body: [
					"CommentVia depende de serviços de terceiros, como Meta e Instagram. Seu uso desses serviços está sujeito aos termos, políticas, permissões, processos de revisão, limites de taxa e disponibilidade deles. Não somos responsáveis por mudanças em plataformas de terceiros, interrupções, ações em contas ou decisões de permissão.",
				],
			},
			{
				title: "Assinaturas e pagamento",
				body: [
					"Se planos pagos forem oferecidos, taxas, períodos de cobrança, termos de renovação e uso incluído serão exibidos no checkout ou no aplicativo. Salvo indicação em contrário, as assinaturas são renovadas até serem canceladas. Impostos podem ser aplicados. Os pagamentos podem ser processados por provedores de terceiros.",
				],
			},
			{
				title: "Recursos beta",
				body: [
					"Podemos oferecer prévias, recursos beta, modelos ou integrações experimentais. Eles podem ser alterados, limitados ou descontinuados a qualquer momento e podem ser menos confiáveis do que recursos geralmente disponíveis.",
				],
			},
			{
				title: "Suspensão e encerramento",
				body: [
					"Você pode parar de usar o CommentVia a qualquer momento. Podemos suspender ou encerrar o acesso se você violar estes Termos, criar risco de segurança ou jurídico, deixar de pagar valores devidos ou usar o serviço de uma forma que possa prejudicar usuários, plataformas ou o CommentVia.",
				],
			},
			{
				title: "Isenções de responsabilidade",
				body: [
					"CommentVia é fornecido “no estado em que se encontra” e “conforme disponível”. Não garantimos disponibilidade ininterrupta, resultados específicos de vendas, aprovação da plataforma, entrega de mensagens ou operação sem erros.",
				],
			},
			{
				title: "Limitação de responsabilidade",
				body: [
					"Na máxima extensão permitida por lei, o CommentVia não será responsável por danos indiretos, incidentais, especiais, consequenciais, exemplares ou punitivos, nem por lucros cessantes, perda de receita, reputação, dados ou oportunidades de negócio. Nossa responsabilidade agregada por reivindicações relacionadas ao serviço é limitada aos valores que você pagou ao CommentVia pelo serviço nos 12 meses anteriores à reivindicação.",
				],
			},
			{
				title: "Alterações e contato",
				body: [
					"Podemos atualizar estes Termos conforme o serviço muda. O uso contínuo após as atualizações significa que você aceita os Termos revisados. Entre em contato pelo e-mail khanhduyvt0101@gmail.com em caso de dúvidas sobre estes Termos.",
				],
			},
		],
	},
	"data-deletion": {
		title: "Instruções para exclusão de dados",
		description:
			"Como solicitar a exclusão da conta do CommentVia e dos dados de conexão da Meta, Instagram, Facebook e Google.",
		lastUpdated: "15 de dezembro de 2026",
		intro: [
			"Você pode solicitar a exclusão dos dados da sua conta do CommentVia e dos dados de plataformas conectadas a qualquer momento.",
			"Esta página é fornecida para a Análise do App da Meta, a verificação do Google OAuth e usuários que desejam remover dados associados a contas conectadas do Instagram, Facebook ou Google.",
		],
		sections: [
			{
				title: "Exclua você mesmo",
				items: [
					"Desconectar: no CommentVia, abra Conexões e desconecte a conta. Excluímos o token de acesso na hora e paramos de processar novos comentários.",
					"Remover o CommentVia do Instagram: no Instagram, vá em Configurações → Apps e sites e remova o CommentVia. O Instagram nos avisa e excluímos o seu token e todos os dados do Instagram vinculados a essa conta.",
					"Para excluir tudo, incluindo a sua conta do CommentVia, siga “Como solicitar a exclusão” abaixo.",
				],
			},
			{
				title: "Como solicitar a exclusão",
				items: [
					"Envie um e-mail para khanhduyvt0101@gmail.com a partir do endereço de e-mail associado à sua conta do CommentVia.",
					"Use o assunto: solicitação de exclusão de dados do CommentVia.",
					"Informe se você deseja excluir apenas os dados de plataformas conectadas ou sua conta completa do CommentVia.",
				],
			},
			{
				title: "O que excluímos",
				items: [
					"Informações de perfil da conta, preferências do workspace, sessões e registros de autenticação quando permitido por lei.",
					"Identificadores e tokens de contas conectadas do Instagram, Facebook e Google armazenados pelo CommentVia.",
					"Regras de automação, URLs de posts, palavras-chave, respostas públicas, destinos de links de DM e análises relacionadas associadas ao seu workspace.",
				],
			},
			{
				title: "Se você comentou na publicação de um criador",
				body: [
					"Se você comentou na publicação de um criador que usa o CommentVia e quer que os dados do seu comentário sejam removidos do CommentVia, envie um e-mail para khanhduyvt0101@gmail.com com o seu nome de usuário do Instagram; excluímos em até 30 dias. O seu comentário continua no Instagram; só o criador ou você podem removê-lo lá.",
				],
			},
			{
				title: "Callback de exclusão de dados da Meta",
				body: [
					"Quando a Meta envia uma solicitação assinada de exclusão de dados, o CommentVia verifica a solicitação e retorna um código de confirmação com uma URL de status. Em seguida, removemos os dados associados ao usuário da Meta ou à conta empresarial conectada quando eles existem em nossos sistemas.",
				],
			},
			{
				title: "Exceções de retenção",
				body: [
					"Podemos reter registros limitados quando necessário para segurança, prevenção de fraude, conformidade legal, contabilidade, resolução de disputas ou recuperação de backups. Os registros retidos são excluídos ou desidentificados quando não forem mais necessários.",
				],
			},
			{
				title: "Prazo",
				body: [
					"Nosso objetivo é concluir solicitações de exclusão em até 30 dias, a menos que um período mais longo seja exigido por lei, revisão de segurança ou verificação da plataforma.",
				],
			},
		],
	},
};
