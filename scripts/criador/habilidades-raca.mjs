import { subtiposDaRaca } from "./pecas.mjs";
import { normalizar } from "./regras.mjs";

const ESCOLHA_UMA = /escolha (uma|um|1)\b/i;
const prefixo = (nome) => (nome.includes(":") ? normalizar(nome.split(":")[0]) : null);

/**
 * Habilidades de uma raça: as que o item concede ("fixas", que podem ser trocadas), os grupos de "escolha uma" e os
 * outros poderes raciais com o nome da raça no subtipo ("extras"). `trocavel` diz se há algo para o jogador decidir.
 */
export function habilidadesDaRaca(c, raca) {
	const vazio = { fixas: [], grupos: [], extras: [], trocavel: false };
	if (!raca) return vazio;
	const item = (uuid) => c.itens.find((i) => i.uuid === uuid);
	const fixas = [];
	const grupos = [];
	for (const g of raca.system?.grants ?? []) {
		const itens = (g.choices ?? []).map((x) => item(x.uuid)).filter(Boolean);
		if (itens.length > 1 && ESCOLHA_UMA.test(`${g.title ?? ""} ${g.desc ?? ""}`)) grupos.push({ titulo: g.title || "Escolha uma", itens });
		else fixas.push(...itens);
	}
	const usados = new Set([...fixas, ...grupos.flatMap((g) => g.itens)].map((p) => normalizar(p.name)));
	const minhas = subtiposDaRaca(raca.name);
	const extras = [];
	for (const p of c.poderes) {
		if (p.system?.tipo !== "racial" || usados.has(normalizar(p.name)) || !minhas.has(normalizar(p.system?.subtipo))) continue;
		usados.add(normalizar(p.name));
		// "Linhagem Kipane: Vento" de outro módulo entra no grupo das linhagens, não na lista de trocas.
		const grupo = grupos.find((g) => prefixo(p.name) && g.itens.some((i) => prefixo(i.name) === prefixo(p.name)));
		if (grupo) grupo.itens.push(p);
		else extras.push(p);
	}
	return { fixas, grupos, extras, trocavel: grupos.length > 0 || (fixas.length > 0 && extras.length > 0) };
}
