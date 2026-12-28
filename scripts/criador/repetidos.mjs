import { MODULE_ID } from "../constants.mjs";
import { warn } from "../util.mjs";
import { lerItens, limparConteudo, OPCAO_ESCOLHAS, repetidos } from "./fontes.mjs";

/** Janela "qual versão usar" para o conteúdo que existe em mais de um módulo. */
const escapar = (t) => foundry.utils.escapeHTML(String(t ?? ""));
const TIPOS = { race: "Raça", classe: "Classe", poder: "Poder", magia: "Magia" };
const titulo = (pacote) => (pacote === "tormenta20" ? game.system.title : pacote === "world" ? "Mundo" : game.modules.get(pacote)?.title ?? pacote);
const escolhasGravadas = () => game.settings.get(MODULE_ID, OPCAO_ESCOLHAS) ?? {};

export async function abrirRepetidos(lista = null) {
	lista ??= repetidos(await lerItens(true));
	if (!lista.length) return ui.notifications.info("Nenhum conteúdo repetido entre os módulos.");
	const gravadas = escolhasGravadas();
	const todosPacotes = new Set();
	const linhas = lista
		.sort((a, b) => a.itens[0].type.localeCompare(b.itens[0].type) || a.itens[0].name.localeCompare(b.itens[0].name))
		.map(({ itens }, i) => {
			const pacotes = [...new Set(itens.map((x) => x.pacote.split(".")[0]))];
			pacotes.forEach((p) => todosPacotes.add(p));
			const padrao = pacotes.includes("tormenta20") ? "tormenta20" : pacotes[0];
			const atual = pacotes.includes(gravadas[lista[i].chave]) ? gravadas[lista[i].chave] : padrao;
			const novo = gravadas[lista[i].chave] ? "" : ` <em>(novo)</em>`;
			const { type, name, system } = itens[0];
			return `<label class="t20c-rep" style="display:flex;gap:.5em;align-items:center;margin:.2em 0"><span style="flex:1"><strong>${escapar(name)}</strong>${novo} <small>${TIPOS[type]}${system?.subtipo ? ` · ${escapar(system.subtipo)}` : ""}</small></span>
				<select name="r${i}" style="flex:0 0 45%">${pacotes.map((p) => `<option value="${escapar(p)}" ${p === atual ? "selected" : ""}>${escapar(titulo(p))}</option>`).join("")}</select></label>`;
		})
		.join("");
	const emTudo = [...todosPacotes].map((p) => `<option value="${escapar(p)}">${escapar(titulo(p))}</option>`).join("");

	const escolhas = await foundry.applications.api.DialogV2.wait({
		window: { title: `Conteúdo repetido (${lista.length})`, icon: "fa-solid fa-code-compare", resizable: true },
		position: { width: 640 },
		content: `<p>Escolha de qual módulo usar cada item. Vale para o criador, a subida de nível e as distinções.</p>
			<label>Usar em tudo o que tiver: <select data-em-tudo><option value="">—</option>${emTudo}</select></label>
			<input type="search" data-busca placeholder="Buscar">
			<div style="max-height:50vh;overflow:auto">${linhas}</div>`,
		buttons: [
			{ action: "ok", label: "Salvar", icon: "fa-solid fa-check", default: true, callback: (_e, botao) => Object.fromEntries(lista.map((g, i) => [g.chave, botao.form.elements[`r${i}`].value])) },
			{ action: "cancelar", label: "Cancelar", icon: "fa-solid fa-xmark" }
		],
		rejectClose: false,
		render: (_e, dialogo) => {
			const raiz = dialogo.element;
			raiz.querySelector("[data-em-tudo]").addEventListener("change", (ev) => {
				for (const s of raiz.querySelectorAll(".t20c-rep select")) if ([...s.options].some((o) => o.value === ev.target.value)) s.value = ev.target.value;
			});
			const busca = raiz.querySelector("[data-busca]");
			busca.addEventListener("keydown", (ev) => ev.key === "Enter" && ev.preventDefault());
			busca.addEventListener("input", () => {
				const q = busca.value.toLowerCase();
				for (const l of raiz.querySelectorAll(".t20c-rep")) l.style.display = l.textContent.toLowerCase().includes(q) ? "flex" : "none";
			});
		}
	});
	if (!escolhas || typeof escolhas !== "object") return;
	await game.settings.set(MODULE_ID, OPCAO_ESCOLHAS, { ...gravadas, ...escolhas });
	limparConteudo();
}

/** Ao ligar a opção (abrir = true) mostra a janela; ao entrar no mundo, só avisa se há repetido sem escolha. */
export async function avisarRepetidos(abrir) {
	try {
		const lista = repetidos(await lerItens(true));
		if (abrir) return lista.length ? abrirRepetidos(lista) : null;
		const gravadas = escolhasGravadas();
		const novos = lista.filter((g) => !gravadas[g.chave]).length;
		if (novos) ui.notifications.info(`Tormenta20 — Correções: ${novos} itens repetidos sem escolha de módulo. Veja em Configurar Módulos > Conteúdo repetido.`);
	} catch (error) {
		warn("Falha ao procurar conteúdo repetido.", error);
	}
}

export function registrarRepetidos() {
	class MenuRepetidos extends foundry.applications.api.ApplicationV2 {
		async render() {
			await abrirRepetidos();
			return this;
		}
	}
	game.settings.registerMenu(MODULE_ID, "menuRepetidos", {
		name: "Conteúdo repetido entre módulos",
		label: "Escolher versões",
		hint: "Refaz a varredura e permite trocar o módulo usado em cada item repetido (vale com a busca em todos os compêndios ligada).",
		icon: "fa-solid fa-code-compare",
		type: MenuRepetidos,
		restricted: true
	});
}
