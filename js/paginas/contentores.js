/* ==========================================================================
   Contentores
   --------------------------------------------------------------------------
   O estado (NORMAL / CHEIO / DANIFICADO) é o mesmo que a aplicação Android
   actualiza sempre que um chefe envia um reporte.
   A página abre filtrada quando é chamada a partir do Painel de Controlo.
   ========================================================================== */

import { COLECCOES, observar, obterTodos, criar, actualizar, eliminar } from "../dados/repositorio.js";
import { ICONES } from "../ui/icones.js";
import { esc, ou, valor, aviso, abrirModal, confirmar,
         semResultados, aCarregar, erroLigacao } from "../ui/componentes.js";

export const META = {
    titulo:    "Contentores",
    subtitulo: "Contentores por quarteira e estado actual"
};

const ESTADOS = ["NORMAL", "CHEIO", "DANIFICADO"];

export function montar(raiz, parametros = {}) {
    let lista  = [];
    let chefes = [];
    let procura = "";
    let filtro  = ESTADOS.includes(parametros.estado) ? parametros.estado : "";

    raiz.innerHTML = `
        <div class="card">
            <div class="card-search">
                <input class="inp-srch" id="procura" placeholder="Pesquisar por código, localização, chefe ou quarteira...">
                <select class="inp-srch" id="filtro">
                    <option value="">Todos os estados</option>
                    ${ESTADOS.map(e => `<option value="${e}" ${e === filtro ? "selected" : ""}>${e.charAt(0) + e.slice(1).toLowerCase()}</option>`).join("")}
                </select>
            </div>
            <div class="card-info" id="contagem"></div>
            <div class="ulist" id="lista">${aCarregar()}</div>
        </div>`;

    const caixaLista    = raiz.querySelector("#lista");
    const caixaContagem = raiz.querySelector("#contagem");

    raiz.querySelector("#procura").addEventListener("input", evento => {
        procura = evento.target.value.trim().toLowerCase();
        desenhar();
    });
    raiz.querySelector("#filtro").addEventListener("change", evento => {
        filtro = evento.target.value;
        desenhar();
    });

    function visiveis() {
        return lista
            .filter(c => !filtro || (c.estado ?? "NORMAL") === filtro)
            .filter(c => !procura || [c.codigo, c.localizacao, c.nomeChefe, c.quarteira]
                .some(campo => String(campo ?? "").toLowerCase().includes(procura)))
            .sort((a, b) => String(a.codigo ?? "").localeCompare(String(b.codigo ?? ""), "pt", { numeric: true }));
    }

    function desenhar() {
        const dados = visiveis();
        caixaContagem.textContent =
            `${dados.length} ${dados.length === 1 ? "contentor" : "contentores"}` +
            (filtro ? ` · estado ${filtro}` : "");

        caixaLista.innerHTML = dados.length === 0
            ? semResultados(filtro || procura ? "Nenhum contentor nesta categoria." : "Nenhum contentor registado.")
            : dados.map(c => {
                const estado = ou(c.estado, "NORMAL");
                const classe = estado === "CHEIO" ? "rr" : estado === "DANIFICADO" ? "ro" : "rn";
                return `
                <div class="uitem">
                    <div class="uav ${esc(estado.toLowerCase())}">${ICONES.contentor}</div>
                    <div class="uinfo">
                        <div class="uname">Contentor ${esc(ou(c.codigo))}</div>
                        <div class="umeta">
                            ${esc(ou(c.localizacao, "sem localização"))} &nbsp;|&nbsp;
                            ${esc(ou(c.nomeChefe, "sem chefe"))} &nbsp;|&nbsp;
                            Quarteira ${esc(ou(c.quarteira))}
                        </div>
                        <span class="urole ${classe}">${esc(estado)}</span>
                    </div>
                    <div class="uacts">
                        <button class="bic be" data-editar="${esc(c.id)}" title="Editar">${ICONES.editar}</button>
                        <button class="bic bd" data-apagar="${esc(c.id)}" title="Eliminar">${ICONES.eliminar}</button>
                    </div>
                </div>`; }).join("");

        caixaLista.querySelectorAll("[data-editar]").forEach(botao =>
            botao.addEventListener("click", () => formulario(lista.find(c => c.id === botao.dataset.editar))));
        caixaLista.querySelectorAll("[data-apagar]").forEach(botao =>
            botao.addEventListener("click", () => apagar(lista.find(c => c.id === botao.dataset.apagar))));
    }

    async function formulario(contentor) {
        if (chefes.length === 0) chefes = await obterTodos(COLECCOES.CHEFES);
        if (chefes.length === 0 && !contentor) {
            aviso("Registe primeiro um chefe do quarteirão.", true);
            return;
        }

        const opcoesChefe = chefes.map(c =>
            `<option value="${esc(c.id)}" ${contentor?.chefeId === c.id ? "selected" : ""}>
                ${esc(ou(c.nome))} — Quarteira ${esc(ou(c.quarteira))}
             </option>`).join("");

        abrirModal(contentor ? "Editar contentor" : "Adicionar contentor", `
            <div class="frow">
                <div class="fg">
                    <label class="fl" for="ff-cod">Código *</label>
                    <input class="fi" id="ff-cod" value="${esc(contentor?.codigo ?? "")}" placeholder="CT-001">
                </div>
                <div class="fg">
                    <label class="fl" for="ff-estado">Estado</label>
                    <select class="fi" id="ff-estado">
                        ${ESTADOS.map(e => `<option value="${e}" ${ou(contentor?.estado, "NORMAL") === e ? "selected" : ""}>${e}</option>`).join("")}
                    </select>
                </div>
            </div>
            <div class="fg">
                <label class="fl" for="ff-loc">Localização</label>
                <input class="fi" id="ff-loc" value="${esc(contentor?.localizacao ?? "")}" placeholder="Junto ao mercado">
            </div>
            <div class="fg">
                <label class="fl" for="ff-chefe">Chefe responsável</label>
                <select class="fi" id="ff-chefe">${opcoesChefe}</select>
            </div>
            <p class="fajuda">A quarteira é preenchida a partir do chefe escolhido.</p>
        `, [
            { texto: "Cancelar", classe: "btn-s" },
            { texto: "Guardar",  classe: "btn-p", icone: ICONES.visto, accao: () => guardar(contentor) }
        ]);
    }

    async function guardar(contentor) {
        const codigo = valor("ff-cod");
        if (!codigo) {
            aviso("Indique o código do contentor.", true);
            return false;
        }

        const chefe = chefes.find(c => c.id === valor("ff-chefe"));
        const local = valor("ff-loc");

        const dados = {
            codigo,
            estado:      valor("ff-estado") || "NORMAL",
            localizacao: local || ou(chefe?.quarteira, ""),
            chefeId:     chefe?.id ?? contentor?.chefeId ?? "",
            nomeChefe:   chefe?.nome ?? contentor?.nomeChefe ?? "",
            quarteira:   chefe?.quarteira ?? contentor?.quarteira ?? ""
        };

        try {
            if (contentor) {
                await actualizar(COLECCOES.CONTENTORES, contentor.id, dados);
                aviso("Contentor actualizado.");
            } else {
                await criar(COLECCOES.CONTENTORES, dados);
                aviso("Contentor adicionado.");
            }
        } catch (erro) {
            console.error(erro);
            aviso("Erro ao guardar: " + erro.message, true);
            return false;
        }
    }

    async function apagar(contentor) {
        if (!contentor) return;
        const confirmado = await confirmar("Eliminar contentor",
            `Eliminar o contentor "${ou(contentor.codigo)}" da quarteira ${ou(contentor.quarteira)}?`);
        if (!confirmado) return;
        try {
            await eliminar(COLECCOES.CONTENTORES, contentor.id);
            aviso("Contentor eliminado.");
        } catch (erro) {
            aviso("Erro ao eliminar: " + erro.message, true);
        }
    }

    const cancelarContentores = observar(COLECCOES.CONTENTORES, dados => { lista = dados; desenhar(); },
        erro => { caixaLista.innerHTML = erroLigacao(erro); });
    const cancelarChefes = observar(COLECCOES.CHEFES, dados => { chefes = dados; });

    return {
        cancelar: () => { cancelarContentores?.(); cancelarChefes?.(); },
        adicionar: { texto: "Adicionar Contentor", accao: () => formulario(null) }
    };
}
