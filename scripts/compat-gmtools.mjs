/**
 * Compatibilidade com o T20 Hayd GMTools: desliga as opções dele que fazem
 * o mesmo trabalho das correções deste módulo. Só o Mestre ativo altera.
 */
import { MODULE_ID } from "./constants.mjs";

const GMTOOLS = "t20-hayd-gmtools";
const OPCAO = "compatGmtools";

const DESLIGAR = [
	// Automação de itens ("sugerir automações" fica como estiver)
	"automacoesEnabled",
	// Assistente de Criação
	"criacaoAtivo", "niveisAtivo",
	// Combate e regras (ficam só as 4 de mesa)
	"manobraUso", "flanqueamento", "investida", "posicaoElevada", "camuflagem", "fortificacao",
	"limitePm", "ataquesMirados", "penalidadeArmaduraUso", "efeitosCriticos", "falhasCriticas",
	"morteLesoes", "morteFerimentoPermanente", "morteDesafiando", "morteDesafiandoCruel",
	"morteMarcarMorto", "cenaTormenta20", "cenaTormentaDescanso",
	// Ferramentas de mesa (fica "mensagensDano")
	"reguaEfeitos", "previewDano",
	// Culinária (os pratos especiais são deste módulo; a avançada depende desta)
	"culinaria",
	// Correções do sistema
	"custoPmTotal", "limparZeros", "desempenhoSistema"
];

/** O que ainda está ligado e precisa mudar. */
function conflitos() {
	const lista = [];
	const ver = (chave, emConflito, novo, nome) => {
		// Opção que não existe nesta versão do GMTools é ignorada.
		const def = game.settings.settings.get(`${GMTOOLS}.${chave}`);
		if (!def) return;
		const atual = game.settings.get(GMTOOLS, chave);
		if (!emConflito(atual)) return;
		lista.push({ chave, valor: novo(atual), nome: nome ?? game.i18n.localize(def.name ?? chave), reload: !!def.requiresReload || ["desempenhoSistema", "culinaria"].includes(chave) });
	};

	// "Escolher o que esconder": um objeto com chave geral.
	ver("metagame", (v) => v?.ativo !== false, (v) => ({ ...v, ativo: false }), "Escolher o que esconder");
	ver("morteRegra", (v) => v !== "padrao", () => "padrao");
	for (const chave of DESLIGAR) ver(chave, (v) => v === true, () => false);
	return lista;
}

let ocupado = false;
let recusado = false;

async function verificar() {
	const modo = game.settings.get(MODULE_ID, OPCAO);
	if (ocupado || modo === "nunca" || (modo === "perguntar" && recusado)) return;
	const lista = conflitos();
	if (!lista.length) return;

	ocupado = true;
	try {
		if (modo === "perguntar") {
			const itens = lista.map((c) => `<li>${foundry.utils.escapeHTML(c.nome)}</li>`).join("");
			const sim = await foundry.applications.api.DialogV2.confirm({
				window: { title: "Conflito com o T20 Hayd GMTools" },
				content: `<p>Estas opções do GMTools conflitam com o Tormenta20 — Correções. Desligar agora?</p><ul style="max-height:300px;overflow:auto">${itens}</ul>`,
				rejectClose: false
			});
			if (!sim) {
				recusado = true;
				return;
			}
		}
		// Recalcula: algo pode ter mudado com a janela aberta.
		const atuais = conflitos();
		for (const { chave, valor } of atuais) {
			try {
				await game.settings.set(GMTOOLS, chave, valor);
			} catch (error) {
				console.error(`${MODULE_ID} | Não foi possível ajustar "${chave}" do GMTools`, error);
			}
		}
		ui.notifications.info(`Correções T20: ${atuais.length} opção(ões) do GMTools desligada(s).`);
		if (atuais.some((c) => c.reload)) ui.notifications.warn("Recarregue o mundo (F5) para concluir o ajuste do GMTools.", { permanent: true });
	} finally {
		ocupado = false;
	}
}

Hooks.once("init", () => {
	if (game.system.id !== "tormenta20" || !game.modules.get(GMTOOLS)?.active) return;

	game.settings.register(MODULE_ID, OPCAO, {
		name: "Compatibilidade com o T20 Hayd GMTools",
		hint: "O que fazer quando o GMTools tem ligada uma opção que conflita com este módulo.",
		scope: "world",
		config: true,
		type: String,
		choices: { perguntar: "Perguntar antes de desligar", auto: "Desligar automaticamente", nunca: "Não mexer" },
		default: "perguntar",
		onChange: () => {
			recusado = false;
			if (game.user === game.users.activeGM) verificar();
		}
	});

	Hooks.once("ready", () => {
		if (game.user !== game.users.activeGM) return;
		// Também reage se uma opção for religada (ou pela janela de presets do GMTools).
		const depois = foundry.utils.debounce(verificar, 500);
		const aoMudar = (setting) => {
			if (setting.key?.startsWith(`${GMTOOLS}.`)) depois();
		};
		Hooks.on("createSetting", aoMudar);
		Hooks.on("updateSetting", aoMudar);
		verificar();
	});
});
