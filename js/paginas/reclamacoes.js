/* ==========================================================================
   Reclamações enviadas pelos chefes do quarteirão
   ========================================================================== */

import { COLECCOES, observar, actualizar } from "../dados/repositorio.js";
import { ICONES } from "../ui/icones.js";
import { esc, ou, selo, valor, agora, aviso, abrirModal, maisRecentePrimeiro,
         semResultados, aCarregar, erroLigacao } from "../ui/componentes.js";

export const META = {
    titulo:    "Reclamações",
    subtitulo: "Reclamações recebidas dos chefes do quarteirão"
};

const ESTADOS = ["PENDENTE", "RESPONDIDA"];

export function montar(raiz, parametros = {}) {
    let lista = [];
    let procura = "";
    let filtro  = ESTADOS.includes(parametros.estado) ? parametros.estado : "";

    raiz.innerHTML = `
        <div class="card">
            <div class="card-search">
                <input class="inp-srch" id="procura" placeholder="Pesquisar por assunto, chefe ou quarteira...">
                <select class="inp-srch" id="filtro">
                    <option value="">Todos os estados</option>
                    ${ESTADOS.map(e => `<option value="${e}" ${e === filtro ? "selected" : ""}>${e.charAt(0) + e.slice(1).toLowerCase()}</option>`).join("")}
                </select>
            </div>
            <div class="card-info" id="contagem"></div>
            <div class="rlist" id="lista">${aCarregar()}</div>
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
            .filter(r => !filtro || (r.estado ?? "PENDENTE") === filtro)
            .filter(r => !procura || [r.assunto, r.nomeChefe, r.quarteira, r.descricao]
                .some(campo => String(campo ?? "").toLowerCase().includes(procura)))
            .sort(maisRecentePrimeiro("dataEnvio"));
    }

    function desenhar() {
        const dados = visiveis();
        caixaContagem.textContent =
            `${dados.length} ${dados.length === 1 ? "reclamação" : "reclamações"}` + (filtro ? ` · ${filtro}` : "");

        caixaLista.innerHTML = dados.length === 0
            ? semResultados(filtro || procura ? "Nenhuma reclamação nesta categoria." : "Ainda não há reclamações.")
            : dados.map(r => {
                const pendente = (r.estado ?? "PENDENTE") === "PENDENTE";
                return `
                <div class="ritem" data-id="${esc(r.id)}">
                    <div class="rdot ${pendente ? "dp" : "dr"}"></div>
                    <div class="rbody">
                        <div class="rhd">
                            <span class="rchefe">${esc(ou(r.assunto, "Sem assunto"))}</span>
                            ${selo(r.estado)}
                        </div>
                        <div class="rcont">${esc(ou(r.nomeChefe))} &nbsp;|&nbsp; Quarteira ${esc(ou(r.quarteira))}</div>
                        <div class="rtipo">${esc(ou(r.dataEnvio))}</div>
                    </div>
                </div>`; }).join("");

        caixaLista.querySelectorAll("[data-id]").forEach(linha =>
            linha.addEventListener("click", () => detalhe(lista.find(r => r.id === linha.dataset.id))));
    }

    function detalhe(reclamacao) {
        if (!reclamacao) return;
        const estado = ou(reclamacao.estado, "PENDENTE");

        abrirModal("Reclamação", `
            <div class="drow"><strong>Chefe</strong><span>${esc(ou(reclamacao.nomeChefe))}</span></div>
            <div class="drow"><strong>Quarteira</strong><span>${esc(ou(reclamacao.quarteira))}</span></div>
            <div class="drow"><strong>Assunto</strong><span>${esc(ou(reclamacao.assunto))}</span></div>
            <div class="drow"><strong>Descrição</strong><span>${esc(ou(reclamacao.descricao))}</span></div>
            <div class="drow"><strong>Data de envio</strong><span>${esc(ou(reclamacao.dataEnvio))}</span></div>
            <div class="drow"><strong>Estado</strong><span>${selo(estado)}</span></div>
            ${reclamacao.dataResposta ? `<div class="drow"><strong>Respondida em</strong><span>${esc(reclamacao.dataResposta)}</span></div>` : ""}
            <label class="resp-lbl" for="rec-resp">Resposta ao chefe</label>
            <textarea class="resp-ta" id="rec-resp" placeholder="Escreva a resposta que o chefe vai ver na aplicação">${esc(reclamacao.resposta ?? "")}</textarea>
        `, [
            { texto: "Fechar", classe: "btn-s" },
            {
                texto: estado === "PENDENTE" ? "Enviar resposta" : "Actualizar resposta",
                classe: "btn-p", icone: ICONES.enviar,
                accao: () => gravar(reclamacao)
            }
        ]);
    }

    async function gravar(reclamacao) {
        const resposta = valor("rec-resp");
        if (!resposta) {
            aviso("Escreva uma resposta primeiro.", true);
            return false;
        }
        try {
            await actualizar(COLECCOES.RECLAMACOES, reclamacao.id, {
                estado: "RESPONDIDA",
                resposta,
                dataResposta: agora()
            });
            aviso("Resposta enviada ao chefe.");
        } catch (erro) {
            console.error(erro);
            aviso("Erro ao guardar: " + erro.message, true);
            return false;
        }
    }

    const cancelar = observar(COLECCOES.RECLAMACOES, dados => { lista = dados; desenhar(); },
        erro => { caixaLista.innerHTML = erroLigacao(erro); });

    return { cancelar };
}
