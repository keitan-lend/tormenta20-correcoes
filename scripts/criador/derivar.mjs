import { normalizar } from "./regras.mjs";

/**
 * Classe de outro módulo ou do mundo, sem cadastro pelo botão "Criador": a tabela é montada com o que o compêndio traz
 * (PV e PM do item, perícias e magias do texto, habilidades com o subtipo da classe no nível que o texto diz).
 */
const limpo = (item) => String(item.system?.description?.value ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const chaveDe = (mapa, nome) => Object.keys(mapa).find((k) => normalizar(mapa[k].nome ?? mapa[k]) === normalizar(nome));

export function derivarClasse(item, itens, tabelas) {
	const texto = limpo(item);
	const pacote = item.pacote.split(".")[0];
	const P = tabelas.PERICIAS;
	const pericia = (nome) => chaveDe(P, nome.replace(/\(.*?\)/g, "").trim()) ?? (/^of[ií]cio/i.test(nome.trim()) ? "ofic" : null);
	const nomes = (t, sep) => String(t ?? "").split(sep).map(pericia).filter(Boolean);

	const fixas = String(item.system?.pericias?.inatas ?? "")
		.split(/[,.]/)
		.filter((t) => t.trim() && !/mais \d/i.test(t))
		.map((t) => nomes(t, / ou /))
		.filter((a) => a.length)
		.map((a) => (a.length > 1 ? a : a[0]));
	const opcoes = nomes(texto.match(/mais \d+ entre ([^.]+)\./i)?.[1], /,| e /);

	const variante = texto.match(/variante de (\p{L}+)/iu)?.[1];
	const chaveBase = variante ? chaveDe(tabelas.CLASSES, variante) : undefined;
	const base = tabelas.CLASSES[chaveBase];

	const niveis = {};
	const por = (n, h) => (niveis[n] ??= []).push(h);
	const escolhas = new Map();
	for (const p of itens) {
		if (p.type !== "poder" || p.pacote.split(".")[0] !== pacote) continue;
		if (p.system?.tipo !== "ability" || normalizar(p.system?.subtipo) !== normalizar(item.name)) continue;
		const t = limpo(p);
		const n = Math.min(20, Number(t.slice(0, 80).match(/(\d+)º nível/)?.[1]) || 1);
		const h = { nome: p.name, uuid: p.uuid };
		// "Afinidade Evoluída (6º nível): ..." repetido em vários poderes: são opções da mesma habilidade.
		const grupo = t.match(/^([^().:]+) \(\d+º nível\):/)?.[1];
		if (!grupo) por(n, h);
		else {
			const k = `${n}|${grupo}`;
			if (!escolhas.has(k)) {
				escolhas.set(k, { nome: grupo, escolha: [] });
				por(n, escolhas.get(k));
			}
			escolhas.get(k).escolha.push(h);
		}
	}
	// Variante: as habilidades da classe básica que o texto da variante cita.
	for (const [n, lista] of Object.entries(base?.niveis ?? {}))
		for (const h of lista) if (h.nome && !h.melhora && normalizar(texto).includes(normalizar(h.nome))) por(n, h);
	for (let n = 2; n <= 20; n++) por(n, { poder: true });

	let magias = base?.magias ?? null;
	const tipo = texto.match(/Magias:\s*(arcan|divin)/i)?.[1];
	if (tipo) {
		const atributo = normalizar(texto.match(/Atributo-chave (\p{L}+)/iu)?.[1]).slice(0, 3);
		const iniciais = /\b(três|tres) de 1º/i.test(texto) ? 3 : 2;
		const pares = /n[ií]vel par/i.test(texto);
		magias = {
			tipo: tipo.toLowerCase() === "arcan" ? "arc" : "div",
			atributo: ["int", "sab", "car"].includes(atributo) ? atributo : "int",
			iniciais,
			porNivel: Object.fromEntries(Array.from({ length: 19 }, (_, i) => i + 2).filter((n) => !pares || n % 2 === 0).map((n) => [n, 1])),
			circulos: { 1: 1, ...Object.fromEntries([...texto.matchAll(/(\d)º no (\d+)º/g)].map((m) => [m[2], Number(m[1])])) },
			escolas: null
		};
		const fixa = texto.match(/Começa com ([\p{L} ]+?) e (?:duas|três)/u)?.[1];
		const magia = fixa && itens.find((i) => i.type === "magia" && normalizar(i.name) === normalizar(fixa));
		if (magia) por(1, { nome: magia.name, uuid: magia.uuid });
	}

	const proficiencias = base?.proficiencias ?? [
		...(/armas marciais/i.test(texto) ? ["marciais"] : []),
		...(/armaduras pesadas/i.test(texto) ? ["pesadas"] : []),
		...(/\bescudos\b/i.test(texto) ? ["escudos"] : [])
	];
	const pv = Number(item.system?.pvPorNivel) || 0;
	return {
		nome: item.name,
		fonte: item.livro,
		uuid: item.uuid,
		homebrew: true,
		variante: chaveBase,
		pv: { inicial: 4 * pv, porNivel: pv },
		pm: { porNivel: Number(item.system?.pmPorNivel) || 0 },
		pericias: { fixas, escolha: Number(item.system?.pericias?.numero) || 0, opcoes: opcoes.length ? opcoes : Object.keys(P).filter((k) => !fixas.flat().includes(k)) },
		proficiencias,
		magias,
		devocao: null,
		niveis
	};
}
