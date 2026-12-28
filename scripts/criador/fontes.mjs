import { MODULE_ID } from "../constants.mjs";
import { normalizar } from "./regras.mjs";
import { derivarClasse } from "./derivar.mjs";

/**
 * Conteúdo dos compêndios (sistema, Suplementos de Arton e o "Itens do livro" deste módulo) e as tabelas
 * transcritas dos livros (dados.mjs). Lido uma vez por sessão, pelo índice (sem carregar cada documento).
 * Com a opção "Criador: buscar em todos os compêndios", entram também os de outros módulos e os do mundo (homebrew).
 */
const PACOTES = new Set(["tormenta20", "suplementos-de-arton", "tormenta20-correcoes"]);
const CAMPOS = [
	"type",
	"folder",
	"img",
	"system.tipo",
	"system.subtipo",
	"system.circulo",
	"system.escola",
	"system.description.value",
	"system.atributos",
	"system.atributosDinamicos",
	"system.grants",
	"system.proficiencia",
	"system.preco",
	"system.pvPorNivel",
	"system.pmPorNivel",
	"system.pericias",
	"system.source",
	`flags.${MODULE_ID}.criador`
];

export const OPCAO_TODOS = "buscarEmTodosCompendios";

let cache = null;

/** Descarta o que foi lido: a próxima janela lê os compêndios de novo. */
export const limparConteudo = () => {
	cache = null;
	tabelas = undefined;
};

export const OPCAO_ESCOLHAS = "escolhasDeFonte";
/** Só estes tipos pedem escolha: nas armas, o criador lista as do sistema e trocar a versão sumiria com elas. */
const COM_ESCOLHA = new Set(["race", "classe", "poder", "magia"]);
const pacoteDe = (item) => item.pacote.split(".")[0];
export const chaveDoItem = (i) => [i.type, i.type === "poder" ? normalizar(i.system?.tipo) : "", i.type === "poder" ? normalizar(i.system?.subtipo) : "", normalizar(i.name)].join("|");

/** Itens com o mesmo nome (e tipo) vindos de mais de um módulo: [{ chave, itens }]. */
export function repetidos(itens) {
	const grupos = new Map();
	for (const i of itens) {
		if (!COM_ESCOLHA.has(i.type)) continue;
		const chave = chaveDoItem(i);
		if (!grupos.has(chave)) grupos.set(chave, []);
		grupos.get(chave).push(i);
	}
	return [...grupos].filter(([, g]) => new Set(g.map(pacoteDe)).size > 1).map(([chave, g]) => ({ chave, itens: g }));
}

/** Troca, em qualquer profundidade, os uuids das versões descartadas pelos da versão escolhida. */
export function trocarUuids(valor, mapa) {
	if (!mapa?.size) return valor;
	if (typeof valor === "string") return mapa.get(valor) ?? valor;
	if (Array.isArray(valor)) return valor.map((v) => trocarUuids(v, mapa));
	if (valor && typeof valor === "object") return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, trocarUuids(v, mapa)]));
	return valor;
}

/** Aplica as escolhas do mestre: devolve a lista sem as versões descartadas e o mapa uuid antigo -> escolhido. */
export function aplicarEscolhas(itens, escolhas) {
	const substituir = new Map();
	for (const { chave, itens: grupo } of repetidos(itens)) {
		const escolhido = grupo.find((i) => pacoteDe(i) === escolhas?.[chave]);
		if (!escolhido) continue;
		for (const i of grupo) if (pacoteDe(i) !== escolhas[chave]) substituir.set(i.uuid, escolhido.uuid);
	}
	const ficam = itens.filter((i) => !substituir.has(i.uuid));
	for (const i of ficam) if (i.system?.grants) i.system = { ...i.system, grants: trocarUuids(i.system.grants, substituir) };
	return { itens: ficam, substituir };
}

/** Quem vence quando o nome se repete: sistema, depois suplementos e este módulo, por último o resto. */
const prioridade = (colecao) => {
	const pacote = colecao.split(".")[0];
	return pacote === "tormenta20" ? 2 : PACOTES.has(pacote) ? 1 : 0;
};

export async function lerItens(todos) {
	const itens = [];
	for (const pack of game.packs) {
		// Compêndio que o mestre escondeu dos jogadores fica de fora (ler o índice dele daria erro).
		if (pack.documentName !== "Item" || (!todos && !PACOTES.has(pack.metadata.packageName)) || !pack.visible) continue;
		const indice = await pack.getIndex({ fields: CAMPOS }).catch((error) => {
			console.warn(`tormenta20-correcoes | Não deu para ler o compêndio ${pack.collection}.`, error);
			return [];
		});
		// pasta: nome da pasta no compêndio (separa armas de verdade de esotéricos e itens de origem).
		for (const e of indice) itens.push({ ...e, uuid: e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}`, pacote: pack.collection, livro: pack.title, pasta: pack.folders?.get(e.folder)?.name ?? "" });
	}
	return itens;
}

export async function conteudo() {
	if (cache) return cache;
	const todos = game.settings.get(MODULE_ID, OPCAO_TODOS);
	let itens = await lerItens(todos);
	let substituir = new Map();
	if (todos) ({ itens, substituir } = aplicarEscolhas(itens, game.settings.get(MODULE_ID, OPCAO_ESCOLHAS)));
	// As listas que tiram nomes repetidos ficam com o primeiro: o conteúdo oficial vem antes.
	if (todos) itens.sort((a, b) => Math.min(prioridade(b.pacote), 1) - Math.min(prioridade(a.pacote), 1));
	const lidos = {};
	for (const i of itens) lidos[i.pacote] = (lidos[i.pacote] ?? 0) + 1;
	console.log(`${MODULE_ID} | Criador (todos os compêndios: ${todos ? "sim" : "não"}) leu:`, lidos);
	const porNome = new Map();
	// Mesmo nome em mais de um pacote: vale o de maior prioridade.
	for (const item of [...itens].sort((a, b) => prioridade(a.pacote) - prioridade(b.pacote))) porNome.set(normalizar(item.name), item);
	cache = {
		substituir,
		itens,
		porNome,
		racas: itens.filter((i) => i.type === "race"),
		classes: itens.filter((i) => i.type === "classe"),
		poderes: itens.filter((i) => i.type === "poder"),
		magias: itens.filter((i) => i.type === "magia"),
		equipamentos: itens.filter((i) => ["arma", "equipamento", "tesouro", "consumivel"].includes(i.type))
	};
	return cache;
}

let tabelas;

const TABELA = { classe: "CLASSES", origem: "ORIGENS", divindade: "DIVINDADES" };

/** Classes, origens e divindades cadastradas em itens de compêndio; com o nome de uma do livro, substituem-na. */
export function juntarHomebrew(base, itens) {
	const r = { CLASSES: { ...base.CLASSES }, ORIGENS: { ...base.ORIGENS }, DIVINDADES: { ...base.DIVINDADES } };
	for (const item of itens) {
		const def = item.flags?.[MODULE_ID]?.criador;
		const nomeDaTabela = TABELA[def?.tipo];
		if (!nomeDaTabela) continue;
		const tabela = r[nomeDaTabela];
		const chave = Object.keys(tabela).find((k) => normalizar(tabela[k].nome) === normalizar(item.name)) ?? normalizar(item.name).replace(/[^a-z0-9]+/g, "");
		tabela[chave] = { ...tabela[chave], ...def.dados, nome: item.name, homebrew: true, ...(def.tipo === "classe" ? { uuid: item.uuid } : {}) };
		if (def.tipo === "divindade") delete tabela[chave].devotosDdA;
	}
	// Classes de fora sem cadastro: entram com a tabela montada pelo texto, se não houver a oficial do mesmo nome.
	const oficial = (i) => PACOTES.has(i.pacote.split(".")[0]);
	const classes = itens.filter((i) => i.type === "classe");
	for (const item of classes) {
		if (oficial(item) || item.flags?.[MODULE_ID]?.criador || classes.some((o) => oficial(o) && normalizar(o.name) === normalizar(item.name))) continue;
		const chave = Object.keys(r.CLASSES).find((k) => normalizar(r.CLASSES[k].nome) === normalizar(item.name)) ?? normalizar(item.name).replace(/[^a-z0-9]+/g, "");
		r.CLASSES[chave] = derivarClasse(item, itens, { ...base, CLASSES: r.CLASSES });
	}
	return r;
}
/** Tabelas de classes, origens e divindades (scripts/criador/dados.mjs). null se ainda não existirem. */
export async function dados() {
	if (tabelas !== undefined) return tabelas;
	try {
		const base = await import("./dados.mjs");
		// Místico, Samurai e Miragem (Guia de NPCs & DBs): só com o compêndio do suplemento ativo.
		const { CLASSES_GUIA, PACOTE_GUIA } = await import("./classes-guia.mjs");
		const oficiais = game.packs.get(PACOTE_GUIA) ? { ...base, CLASSES: { ...base.CLASSES, ...CLASSES_GUIA } } : base;
		if (game.settings.get(MODULE_ID, OPCAO_TODOS)) {
			const c = await conteudo();
			const t = juntarHomebrew(oficiais, c.itens);
			tabelas = { ...oficiais, CLASSES: trocarUuids(t.CLASSES, c.substituir), ORIGENS: trocarUuids(t.ORIGENS, c.substituir), DIVINDADES: trocarUuids(t.DIVINDADES, c.substituir) };
		} else tabelas = oficiais;
	} catch (error) {
		console.warn("tormenta20-correcoes | Tabelas do criador ainda não existem.", error);
		tabelas = null;
	}
	return tabelas;
}

/** Documento completo pelo uuid, como dados para criar no ator. */
export async function dadosDoItem(uuid, extra = {}) {
	const final = cache?.substituir.get(uuid) ?? uuid;
	const doc = final ? await fromUuid(final) : null;
	if (!doc) return null;
	const dados = game.items.fromCompendium(doc);
	return foundry.utils.mergeObject(dados, extra);
}
