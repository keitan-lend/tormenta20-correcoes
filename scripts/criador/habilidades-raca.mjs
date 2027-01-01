import { subtiposDaRaca } from "./pecas.mjs";
import { conferir, normalizar, prerequisitos } from "./regras.mjs";

const ESCOLHA_UMA = /escolha (uma|um|1)\b/i;
const prefixo = (nome) => (nome.includes(":") ? normalizar(nome.split(":")[0]) : null);

/**
 * Habilidades de raça que nunca saem: as desvantagens e as duas de que o criador depende no golem (o Chassi, dos itens
 * do golem; o Propósito de Criação, que tira a origem).
 */
const TRAVADAS = new Set(["medo de altura", "sangue frio", "ossos frageis", "preco da nao vida", "chassi", "proposito de criacao"]);
const travada = (p) => TRAVADAS.has(normalizar(p.name));

const ARMA_NATURAL = /arma natural/;
const daArmaNatural = (p) => ARMA_NATURAL.test(normalizar(String(p.system?.description?.value ?? "").replace(/<[^>]+>/g, " ")));
const doSubtipo = (p, minhas) => {
	const sub = normalizar(p.system?.subtipo);
	return [...minhas].some((r) => sub === r || sub.startsWith(`${r} `));
};

/** Poderes gerais da raça, mais os de "Várias" cujos pré-requisitos a própria raça cumpre (Arma Natural). */
function geraisDaRaca(c, minhas, concedidas) {
	const gerais = c.poderes.filter((p) => p.system?.tipo === "geral" && doSubtipo(p, minhas));
	const naturais = concedidas.filter(daArmaNatural);
	// Só com a arma natural não há o que trocar: ela é o pré-requisito e fica.
	if (!naturais.length || !concedidas.some((p) => !naturais.includes(p) && !travada(p))) return gerais;
	const varias = c.poderes.filter((p) => p.system?.tipo === "geral" && normalizar(p.system?.subtipo) === "varias");
	const nomes = new Set([...concedidas, ...varias].map((p) => normalizar(p.name)));
	const serve = (p) => {
		const reqs = prerequisitos(p.system?.description?.value).map(normalizar);
		return reqs.some((r) => ARMA_NATURAL.test(r) || nomes.has(r)) && reqs.every((r) => ARMA_NATURAL.test(r) || nomes.has(r));
	};
	return [...gerais, ...varias.filter(serve)];
}

/**
 * Habilidades de uma raça: as que o item concede e podem ser trocadas ("fixas"), as que não saem ("travadas"), os
 * grupos de "escolha uma", os outros poderes raciais com o nome da raça no subtipo ("extras") e, com a opção ligada,
 * os poderes gerais de raça ("gerais"). `trocavel` diz se há algo para o jogador decidir.
 */
export function habilidadesDaRaca(c, raca, { comGerais = false } = {}) {
	const vazio = { fixas: [], travadas: [], grupos: [], extras: [], gerais: [], trocavel: false };
	if (!raca) return vazio;
	const item = (uuid) => c.itens.find((i) => i.uuid === uuid);
	const concedidas = [];
	const grupos = [];
	for (const g of raca.system?.grants ?? []) {
		const itens = (g.choices ?? []).map((x) => item(x.uuid)).filter(Boolean);
		if (itens.length > 1 && ESCOLHA_UMA.test(`${g.title ?? ""} ${g.desc ?? ""}`)) grupos.push({ titulo: g.title || "Escolha uma", itens });
		else concedidas.push(...itens);
	}
	const usados = new Set([...concedidas, ...grupos.flatMap((g) => g.itens)].map((p) => normalizar(p.name)));
	const minhas = subtiposDaRaca(raca.name);
	const extras = [];
	for (const p of c.poderes) {
		if (p.system?.tipo !== "racial" || usados.has(normalizar(p.name)) || !minhas.has(normalizar(p.system?.subtipo)) || travada(p)) continue;
		usados.add(normalizar(p.name));
		// "Linhagem Kipane: Vento" de outro módulo entra no grupo das linhagens, não na lista de trocas.
		const grupo = grupos.find((g) => prefixo(p.name) && g.itens.some((i) => prefixo(i.name) === prefixo(p.name)));
		if (grupo) grupo.itens.push(p);
		else extras.push(p);
	}
	const fixas = concedidas.filter((p) => !travada(p));
	const gerais = comGerais ? geraisDaRaca(c, minhas, concedidas).filter((p) => !usados.has(normalizar(p.name))) : [];
	return { fixas, travadas: concedidas.filter(travada), grupos, extras, gerais, trocavel: grupos.length > 0 || (fixas.length > 0 && extras.length + gerais.length > 0) };
}

/** Habilidades raciais que o personagem pode pegar ao subir de nível (sem desvantagens nem as de "escolha uma"). */
export function raciaisParaSubir(c, nomeDaRaca) {
	if (!nomeDaRaca) return [];
	const minhas = subtiposDaRaca(nomeDaRaca);
	const raca = c.itens.find((i) => i.type === "race" && normalizar(i.name) === normalizar(nomeDaRaca));
	const deGrupo = new Set(habilidadesDaRaca(c, raca).grupos.flatMap((g) => g.itens.map((p) => normalizar(p.name))));
	return c.poderes
		.filter((p) => p.system?.tipo === "racial" && minhas.has(normalizar(p.system?.subtipo)) && !travada(p) && !deGrupo.has(normalizar(p.name)))
		.sort((a, b) => a.name.localeCompare(b.name));
}

/** As habilidades da raça que atendem um pré-requisito, ou null quando ele não fala de habilidade de raça. */
function atendem(requisito, h) {
	const r = normalizar(requisito);
	const todas = [...h.fixas, ...h.travadas, ...h.extras, ...h.gerais];
	if (ARMA_NATURAL.test(r)) return [...h.fixas, ...h.travadas, ...h.extras].filter(daArmaNatural);
	const nomeadas = todas.filter((p) => normalizar(p.name) === r);
	return nomeadas.length ? nomeadas : null;
}

/** Por que este poder geral de raça não pode ser marcado com as habilidades mantidas (null = pode). */
export function impedimento(poder, h, mantidas, contexto) {
	if (!h.gerais.includes(poder)) return null;
	for (const req of prerequisitos(poder.system?.description?.value)) {
		const opcoes = atendem(req, h);
		if (opcoes) {
			if (!opcoes.some((p) => mantidas.has(p.uuid))) return `pede ${req}`;
		}
		// Devoção e classe só são escolhidas depois deste passo.
		else if (/devot|classe|^magias$/.test(normalizar(req)) || conferir(req, contexto) === false) return `pede ${req}`;
	}
	return null;
}

/** A habilidade marcada é pré-requisito de um poder geral marcado (e não há outra que o atenda)? */
export function exigidaPor(habilidade, h, mantidas) {
	const dono = h.gerais.find((g) => mantidas.has(g.uuid) && prerequisitos(g.system?.description?.value).some((req) => {
		const opcoes = atendem(req, h);
		return opcoes?.includes(habilidade) && !opcoes.some((p) => p !== habilidade && mantidas.has(p.uuid));
	}));
	return dono ? `exigida por ${dono.name}` : null;
}
