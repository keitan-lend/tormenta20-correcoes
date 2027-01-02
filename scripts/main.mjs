import { MODULE_ID, SYSTEM_VERSIONS_VERIFIED } from "./constants.mjs";
import { FIXES } from "./fixes/index.mjs";
import { limparConteudo, OPCAO_ESCOLHAS, OPCAO_TODOS } from "./criador/fontes.mjs";
import { avisarRepetidos, registrarRepetidos } from "./criador/repetidos.mjs";
import { registrarHomebrew } from "./criador/homebrew.mjs";
import { registrarOpcionais } from "./opcionais/config.mjs";
import { JanelaOpcionais } from "./opcionais/janela.mjs";
import { iniciarOpcionais, prontoOpcionais } from "./opcionais/index.mjs";
import { log, sistemaResolve, warn } from "./util.mjs";
import "./compat-gmtools.mjs";

const active = [];

Hooks.once("init", () => {
	if (game.system.id !== "tormenta20") return;

	game.settings.register(MODULE_ID, OPCAO_TODOS, {
		name: "Criador: buscar em todos os compêndios",
		hint: "Além do sistema, dos Suplementos de Arton e dos Itens do livro, o criador, a subida de nível e as distinções passam a ler os compêndios de Item de outros módulos e do mundo (homebrew). Ao ligar, pergunta qual versão usar quando o nome se repete.",
		scope: "world",
		config: true,
		type: Boolean,
		default: true,
		onChange: (ligado, _opcoes, userId) => {
			limparConteudo();
			if (ligado && game.user.isGM && (!userId || userId === game.userId)) avisarRepetidos(true);
		}
	});
	game.settings.register(MODULE_ID, OPCAO_ESCOLHAS, { scope: "world", config: false, type: Object, default: {}, onChange: limparConteudo });
	registrarRepetidos();
	game.settings.register(MODULE_ID, "trocaDePoderesDeRaca", {
		name: "Poderes de raça: trocar por gerais e pegar ao subir de nível",
		hint: "Na criação, permite trocar habilidades da raça por poderes gerais dela (desvantagens ficam). Na subida de nível, lista as habilidades raciais entre as opções de poder.",
		scope: "world",
		config: true,
		type: Boolean,
		default: false
	});
	game.settings.register(MODULE_ID, "poderesExtrasNoNivel", {
		name: "Subida de nível: outros poderes concedidos",
		hint: "Lista os poderes concedidos da divindade do personagem entre as opções de poder do nível.",
		scope: "world",
		config: true,
		type: Boolean,
		default: false
	});
	registrarHomebrew();
	// Item criado ou editado num compêndio aparece na próxima janela, sem recarregar.
	Hooks.on("updateCompendium", limparConteudo);

	for (const fix of FIXES) {
		const resolvida = sistemaResolve(fix.id);
		game.settings.register(MODULE_ID, fix.id, {
			name: resolvida ? `${fix.name} (resolvida pelo sistema)` : fix.name,
			hint: resolvida ? `O sistema instalado já faz isso; a correção fica desligada. ${fix.hint ?? ""}` : fix.hint,
			scope: "world",
			config: true,
			type: Boolean,
			default: fix.default ?? true,
			requiresReload: true
		});
	}
	registrarOpcionais(JanelaOpcionais);

	if (!globalThis.libWrapper) {
		warn("libWrapper não está ativo; nenhuma correção foi carregada.");
		return;
	}

	const resolvidas = [];
	for (const fix of FIXES) {
		if (sistemaResolve(fix.id)) {
			resolvidas.push(fix.id);
			continue;
		}
		if (!game.settings.get(MODULE_ID, fix.id)) continue;
		try {
			fix.init?.();
			active.push(fix);
		} catch (error) {
			console.error(`${MODULE_ID} | Falha ao ativar "${fix.id}"`, error);
		}
	}
	log(`Correções ativas: ${active.map((f) => f.id).join(", ") || "nenhuma"}`);
	if (resolvidas.length) log(`Resolvidas pelo sistema: ${resolvidas.join(", ")}`);
	try {
		iniciarOpcionais();
	} catch (error) {
		console.error(`${MODULE_ID} | Falha ao preparar as regras opcionais`, error);
	}
});

Hooks.once("ready", () => {
	if (game.system.id !== "tormenta20") return;

	if (!globalThis.libWrapper && game.user.isGM) {
		ui.notifications.error("Tormenta20 — Correções: ative o módulo libWrapper para as correções funcionarem.", {
			permanent: true
		});
	}
	if (!SYSTEM_VERSIONS_VERIFIED.includes(game.system.version) && game.user.isGM) {
		ui.notifications.warn(
			`Tormenta20 — Correções foi conferido com o sistema ${SYSTEM_VERSIONS_VERIFIED.join(" e ")}; você está usando ${game.system.version}. `
				+ "Se algo estranho acontecer, desligue a correção suspeita nas configurações do módulo."
		);
	}

	if (game.user.isGM && game.settings.get(MODULE_ID, OPCAO_TODOS)) avisarRepetidos(!Object.keys(game.settings.get(MODULE_ID, OPCAO_ESCOLHAS)).length);

	try {
		prontoOpcionais();
	} catch (error) {
		console.error(`${MODULE_ID} | Falha no "ready" das regras opcionais`, error);
	}
	for (const fix of active) {
		try {
			fix.ready?.();
		} catch (error) {
			console.error(`${MODULE_ID} | Falha no "ready" de "${fix.id}"`, error);
		}
	}
});
