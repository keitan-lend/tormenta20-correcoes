import { MODULE_ID } from "../constants.mjs";
import { warn } from "../util.mjs";
import { dados, limparConteudo } from "./fontes.mjs";
import { normalizar } from "./regras.mjs";

/**
 * Cadastro de classes, origens e divindades num item de compêndio (flag "criador"). O sistema não guarda esses dados:
 * o item de classe só tem PV e PM por nível, e não há tipo de item para origem ou divindade.
 */
const escapar = (t) => foundry.utils.escapeHTML(String(t ?? ""));
const lista = (v) => [v ?? []].flat();
const PROFICIENCIAS = { marciais: "Armas marciais", pesadas: "Armaduras pesadas", escudos: "Escudos" };
const CIRCULOS = { todo: { 1: 1, 5: 2, 9: 3, 13: 4, 17: 5 }, pares: { 1: 1, 6: 2, 10: 3, 14: 4 } };
const porNivel = (ritmo) => Object.fromEntries(Array.from({ length: 19 }, (_, i) => i + 2).filter((n) => ritmo === "todo" || n % 2 === 0).map((n) => [n, 1]));

const opcoes = (mapa, atual) => Object.entries(mapa).map(([k, r]) => `<option value="${k}" ${k === atual ? "selected" : ""}>${escapar(r)}</option>`).join("");
const marcas = (nome, mapa, marcados) =>
	`<div style="display:flex;flex-wrap:wrap;gap:.2em .8em">${Object.entries(mapa).map(([k, r]) => `<label><input type="checkbox" name="${nome}" value="${k}" ${marcados.includes(k) ? "checked" : ""}> ${escapar(r)}</label>`).join("")}</div>`;
const campo = (rotulo, html) => `<div class="form-group"><label>${rotulo}</label><div class="form-fields">${html}</div></div>`;
const texto = (nome, valor) => `<input type="text" name="${nome}" value="${escapar(valor)}">`;
const numero = (nome, valor) => `<input type="number" name="${nome}" value="${Number(valor) || 0}" min="0">`;
const zona = (nome, rotulo) => `<div data-zona="${nome}" style="border:1px dashed;padding:.4em;margin:.3em 0"><strong>${rotulo}</strong> <small>(arraste os itens até aqui)</small><ul></ul></div>`;
const nomeDaLinha = (l) => (l.h ? (l.h.poder ? "Poder de classe" : `${l.h.nome}${l.h.detalhe ? ` ${l.h.detalhe}` : ""}`) : l.escolha ? l.escolha.map((e) => e.nome).join(" ou ") : l.nome);

function formulario(tipo, d, P) {
	if (tipo === "classe") {
		const fixas = lista(d.pericias?.fixas).map((f) => lista(f).join("|")).join(", ");
		const m = d.magias;
		return `${campo("Perícias fixas", texto("fixas", fixas))}<p class="hint">Siglas separadas por vírgula; use | para "uma ou outra". Ex.: luta|pont, fort</p>
			${campo("Quantas à escolha", numero("escolha", d.pericias?.escolha ?? 2))}
			<p>Opções de perícia</p>${marcas("opcoes", P, lista(d.pericias?.opcoes))}
			<p>Proficiências</p>${marcas("proficiencias", PROFICIENCIAS, lista(d.proficiencias))}
			${campo("Magias", `<select name="magiaTipo">${opcoes({ "": "Não lança", arc: "Arcanas", div: "Divinas" }, m?.tipo ?? "")}</select>`)}
			${campo("Atributo das magias", `<select name="magiaAtributo">${opcoes({ int: "Inteligência", sab: "Sabedoria", car: "Carisma" }, m?.atributo ?? "int")}</select>`)}
			${campo("Magias no 1º nível", numero("iniciais", m?.iniciais ?? 2))}
			${campo("Ritmo", `<select name="ritmo">${opcoes({ ...(m ? { manter: "Manter como está" } : {}), todo: "1 por nível, círculo novo a cada 4", pares: "1 por nível par, até o 4º círculo" }, m ? "manter" : "todo")}</select>`)}
			${campo("Devoção", `<select name="devocao">${opcoes({ "": "Opcional", obrigatoria: "Obrigatória", proibida: "Proibida" }, d.devocao ?? "")}</select>`)}
			${campo("Nível das habilidades soltas", numero("nivel", 1))}
			<button type="button" data-poderes>Pôr "Poder de classe" do 2º ao 20º</button>
			${zona("niveis", "Habilidades por nível")}`;
	}
	if (tipo === "origem")
		return `${campo("Tipo", `<select name="tipoOrigem">${opcoes({ basica: "Comum (escolhe 2 benefícios)", especial: "Especial (recebe tudo)", regional: "Regional (recebe tudo)" }, d.tipo ?? "basica")}</select>`)}
			<p>Perícias</p>${marcas("pericias", P, lista(d.pericias))}
			${zona("poderes", "Poderes")}${zona("unico", "Poder único")}${zona("itens", "Itens")}`;
	const todos = (v) => (v === "todas" || v === undefined ? "" : lista(v).join(", "));
	return `${campo("Título", texto("titulo", d.titulo))}${campo("Energia", `<select name="energia">${opcoes({ positiva: "Positiva", negativa: "Negativa", qualquer: "Qualquer" }, d.energia ?? "qualquer")}</select>`)}
		${campo("Arma preferida", texto("armaPreferida", d.armaPreferida))}${campo("Devotos (texto)", texto("devotos", d.devotos))}
		${campo("Raças aceitas", texto("racas", todos(d.devotosLista?.racas)))}${campo("Classes aceitas", texto("classes", todos(d.devotosLista?.classes)))}
		<p class="hint">Separe por vírgula; vazio = todas. Classes sem acento (ex.: barbaro, cacador).</p>
		${campo("Obrigações", `<textarea name="obrigacoes" rows="3">${escapar(d.obrigacoes)}</textarea>`)}
		${zona("poderes", "Poderes concedidos")}`;
}

function ler(tipo, f, linhas, antes) {
	const v = (n) => f.elements[n]?.value?.trim() ?? "";
	const m = (n) => [...f.querySelectorAll(`input[name="${n}"]:checked`)].map((i) => i.value);
	const sem = (l) => l.map(({ nome, uuid, escolha, ...resto }) => (escolha ? { ...resto, escolha } : { ...resto, nome, uuid }));
	if (tipo === "origem") return { ...antes, tipo: v("tipoOrigem"), pericias: m("pericias"), poderes: sem(linhas.poderes), unico: linhas.unico[0] ?? null, itens: linhas.itens };
	if (tipo === "divindade") {
		const aceitos = (t) => (t ? t.split(",").map(normalizar).filter(Boolean) : "todas");
		return { ...antes, titulo: v("titulo"), energia: v("energia"), armaPreferida: v("armaPreferida"), devotos: v("devotos"), obrigacoes: v("obrigacoes"), devotosLista: { racas: aceitos(v("racas")), classes: aceitos(v("classes")) }, poderes: linhas.poderes };
	}
	const niveis = {};
	for (const l of linhas.niveis) (niveis[l.nivel] ??= []).push(l.h);
	let magias = null;
	if (v("magiaTipo")) {
		const ritmo = v("ritmo");
		magias = { ...antes.magias, tipo: v("magiaTipo"), atributo: v("magiaAtributo"), iniciais: Number(v("iniciais")) || 0, ...(ritmo === "manter" ? {} : { porNivel: porNivel(ritmo), circulos: CIRCULOS[ritmo] }) };
	}
	return {
		...antes,
		pericias: { fixas: v("fixas").split(",").map((t) => t.split("|").map((x) => x.trim()).filter(Boolean)).filter((a) => a.length).map((a) => (a.length > 1 ? a : a[0])), escolha: Number(v("escolha")) || 0, opcoes: m("opcoes") },
		proficiencias: m("proficiencias"),
		magias,
		devocao: v("devocao") || null,
		niveis
	};
}

/** O que já existe no item ou, com o mesmo nome, nas tabelas do livro (ponto de partida para editar). */
async function atuais(item, tipo) {
	const gravado = item.getFlag(MODULE_ID, "criador");
	if (gravado?.tipo === tipo) return gravado.dados;
	const t = (await dados())?.[{ classe: "CLASSES", origem: "ORIGENS", divindade: "DIVINDADES" }[tipo]] ?? {};
	return foundry.utils.deepClone(Object.values(t).find((x) => normalizar(x.nome) === normalizar(item.name)) ?? {});
}

async function editar(item) {
	const pack = item.pack ? game.packs.get(item.pack) : null;
	if (pack?.locked) return ui.notifications.warn("Destrave o compêndio (ou copie o item para um seu) antes de cadastrar.");
	let tipo = item.type === "classe" ? "classe" : item.getFlag(MODULE_ID, "criador")?.tipo;
	tipo ??= await foundry.applications.api.DialogV2.wait({
		window: { title: item.name },
		content: "<p>O que este item representa no criador?</p>",
		buttons: [{ action: "origem", label: "Origem" }, { action: "divindade", label: "Divindade" }],
		rejectClose: false
	});
	if (!tipo) return;
	const base = await dados();
	const antes = await atuais(item, tipo);
	// PV e PM vêm do próprio item; o PV inicial é quatro vezes o PV por nível.
	if (tipo === "classe") {
		const pv = Number(item.system.pvPorNivel) || 0;
		Object.assign(antes, { pv: { inicial: 4 * pv, porNivel: pv }, pm: { porNivel: Number(item.system.pmPorNivel) || 0 } });
	}
	const linhas = {
		niveis: Object.entries(antes.niveis ?? {}).flatMap(([nivel, hs]) => hs.map((h) => ({ nivel: Number(nivel), h }))),
		poderes: [...lista(antes.poderes)],
		unico: lista(antes.unico).filter(Boolean),
		itens: [...lista(antes.itens)]
	};

	const desenhar = (raiz) => {
		for (const z of raiz.querySelectorAll("[data-zona]")) {
			const k = z.dataset.zona;
			if (k === "niveis") linhas.niveis.sort((a, b) => a.nivel - b.nivel);
			z.querySelector("ul").innerHTML = linhas[k].map((l, i) => `<li>${k === "niveis" ? `${l.nivel}º: ` : ""}${escapar(nomeDaLinha(l))} <a data-tirar="${k}.${i}"><i class="fa-solid fa-xmark"></i></a></li>`).join("");
		}
	};

	const novo = await foundry.applications.api.DialogV2.wait({
		window: { title: `Criador: ${item.name}`, resizable: true },
		position: { width: 620 },
		content: `<div style="max-height:65vh;overflow:auto">${formulario(tipo, antes, base.PERICIAS)}</div>`,
		buttons: [
			{ action: "ok", label: "Salvar", default: true, callback: (_e, botao) => ler(tipo, botao.form, linhas, antes) },
			{ action: "cancelar", label: "Cancelar" }
		],
		rejectClose: false,
		render: (_e, dialogo) => {
			const raiz = dialogo.element;
			desenhar(raiz);
			raiz.addEventListener("click", (ev) => {
				const tirar = ev.target.closest("[data-tirar]");
				if (tirar) {
					const [k, i] = tirar.dataset.tirar.split(".");
					linhas[k].splice(Number(i), 1);
					desenhar(raiz);
				}
				if (ev.target.closest("[data-poderes]")) {
					for (let n = 2; n <= 20; n++) if (!linhas.niveis.some((l) => l.nivel === n && l.h.poder)) linhas.niveis.push({ nivel: n, h: { poder: true } });
					desenhar(raiz);
				}
			});
			for (const z of raiz.querySelectorAll("[data-zona]")) {
				z.addEventListener("dragover", (ev) => ev.preventDefault());
				z.addEventListener("drop", async (ev) => {
					ev.preventDefault();
					ev.stopPropagation();
					let solto;
					try {
						solto = JSON.parse(ev.dataTransfer.getData("text/plain"));
					} catch {
						return;
					}
					const doc = solto?.type === "Item" ? await fromUuid(solto.uuid) : null;
					if (!doc) return;
					const k = z.dataset.zona;
					const linha = { nome: doc.name, uuid: doc.uuid };
					if (k === "niveis") linhas.niveis.push({ nivel: Math.clamp(Number(raiz.querySelector("[name=nivel]").value) || 1, 1, 20), h: linha });
					else if (k === "unico") linhas.unico = [linha];
					else linhas[k].push(linha);
					desenhar(raiz);
				});
			}
		}
	});
	if (!novo || typeof novo !== "object") return;
	// Apaga antes de gravar: a flag é mesclada, e habilidades removidas voltariam.
	await item.unsetFlag(MODULE_ID, "criador");
	await item.setFlag(MODULE_ID, "criador", { tipo, dados: novo });
	limparConteudo();
	ui.notifications.info(item.pack ? `${item.name}: cadastro salvo.` : `${item.name}: salvo. Arraste o item para um compêndio para o criador encontrá-lo.`);
}

export function registrarHomebrew() {
	const botao = (item) =>
		game.user.isGM && ["classe", "poder"].includes(item?.type) && !item.parent
			? { label: "Criador", icon: "fa-solid fa-wand-magic-sparkles", onclick: () => editar(item).catch((error) => warn("Falha no cadastro do criador.", error)) }
			: null;
	Hooks.on("getItemSheetHeaderButtons", (app, botoes) => {
		const b = botao(app.document ?? app.item);
		if (b) botoes.unshift({ ...b, class: "t20c-homebrew" });
	});
	Hooks.on("getHeaderControlsItemSheetV2", (app, controles) => {
		const b = botao(app.document);
		if (b) controles.unshift({ label: b.label, icon: b.icon, action: "t20cHomebrew", onClick: b.onclick });
	});
}
