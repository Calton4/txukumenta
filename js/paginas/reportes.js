/* ==========================================================================
   Reportes enviados pelos chefes do quarteirão
   --------------------------------------------------------------------------
   O administrador vê o detalhe (com fotografia, quando existe), responde e
   marca como resolvido. Ao responder, o contentor volta ao estado NORMAL
   quando o reporte é dado como resolvido.
   ========================================================================== */

import { COLECCOES, observar, actualizar } from "../dados/repositorio.js";
import { ICONES } from "../ui/icones.js";
import { esc, ou, selo, valor, agora, aviso, abrirModal, maisRecentePrimeiro,
         semResultados, aCarregar, erroLigacao } from "../ui/componentes.js";

export const META = {
    titulo:    "Reportes",
    subtitulo: "Ocorrências comunicadas pelos chefes, em tempo real"
};

const ESTADOS = ["PENDENTE", "RESPONDIDO", "RESOLVIDO"];

export function montar(raiz, parametros = {}) {
    let lista = [];
    let procura = "";
    let filtro  = ESTADOS.includes(parametros.estado) ? parametros.estado : "";
    let porAbrir = parametros.aberto ?? null;   // reporte a abrir vindo do Painel

    raiz.innerHTML = `
        <div class="card">
            <div class="card-search">
                <input class="inp-srch" id="procura" placeholder="Pesquisar por chefe, contentor, local ou quarteira...">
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
            .filter(r => !procura || [r.nomeChefe, r.codigoContentor, r.localizacao, r.quarteira, r.tipoReporte]
                .some(campo => String(campo ?? "").toLowerCase().includes(procura)))
            .sort(maisRecentePrimeiro("dataReporte"));
    }

    function desenhar() {
        const dados = visiveis();
        caixaContagem.textContent =
            `${dados.length} ${dados.length === 1 ? "reporte" : "reportes"}` + (filtro ? ` · ${filtro}` : "");

        caixaLista.innerHTML = dados.length === 0
            ? semResultados(filtro || procura ? "Nenhum reporte nesta categoria." : "Ainda não há reportes.")
            : dados.map(r => {
                const pendente = (r.estado ?? "PENDENTE") === "PENDENTE";
                return `
                <div class="ritem" data-id="${esc(r.id)}">
                    <div class="rdot ${pendente ? "dp" : "dr"}"></div>
                    <div class="rbody">
                        <div class="rhd">
                            <span class="rchefe">${esc(ou(r.nomeChefe))}</span>
                            <span class="rq">| Quarteira ${esc(ou(r.quarteira))}</span>
                            ${selo(r.estado)}
                        </div>
                        <div class="rcont">Contentor ${esc(ou(r.codigoContentor))} — ${esc(ou(r.localizacao))}</div>
                        <div class="rtipo">${esc(ou(r.tipoReporte))} &nbsp;·&nbsp; ${esc(ou(r.dataReporte))}${r.fotoUrl ? " &nbsp;·&nbsp; com fotografia" : ""}</div>
                    </div>
                </div>`; }).join("");

        caixaLista.querySelectorAll("[data-id]").forEach(linha =>
            linha.addEventListener("click", () => detalhe(lista.find(r => r.id === linha.dataset.id))));
    }

    function detalhe(reporte) {
        if (!reporte) return;
        const estado = ou(reporte.estado, "PENDENTE");

        const foto = reporte.fotoUrl
            ? `<img class="foto-preview" src="${esc(reporte.fotoUrl)}" alt="Fotografia do reporte" onerror="this.style.display='none'">`
            : "";

        const corpo = `
            <div class="drow"><strong>Chefe</strong><span>${esc(ou(reporte.nomeChefe))}</span></div>
            <div class="drow"><strong>Quarteira</strong><span>${esc(ou(reporte.quarteira))}</span></div>
            <div class="drow"><strong>Contentor</strong><span>${esc(ou(reporte.codigoContentor))}</span></div>
            <div class="drow"><strong>Localização</strong><span>${esc(ou(reporte.localizacao))}</span></div>
            <div class="drow"><strong>Tipo</strong><span>${esc(ou(reporte.tipoReporte))}</span></div>
            <div class="drow"><strong>Data</strong><span>${esc(ou(reporte.dataReporte))}</span></div>
            <div class="drow"><strong>Estado</strong><span>${selo(estado)}</span></div>
            <div class="drow"><strong>Descrição</strong><span>${esc(ou(reporte.descricao))}</span></div>
            ${foto}
            <label class="resp-lbl" for="rep-resp">Resposta ao chefe</label>
            <textarea class="resp-ta" id="rep-resp" placeholder="Escreva a resposta que o chefe vai ver na aplicação">${esc(reporte.resposta ?? "")}</textarea>`;

        const botoes = [{ texto: "Fechar", classe: "btn-s" }];

        botoes.push({
            texto: estado === "PENDENTE" ? "Enviar resposta" : "Actualizar resposta",
            classe: "btn-p", icone: ICONES.enviar,
            accao: () => gravar(reporte, "RESPONDIDO")
        });

        if (estado !== "RESOLVIDO") {
            botoes.push({
                texto: "Marcar resolvido", classe: "btn-res", icone: ICONES.visto,
                accao: () => gravar(reporte, "RESOLVIDO")
            });
        }

        abrirModal("Detalhe do reporte", corpo, botoes);
    }

    async function gravar(reporte, estado) {
        const resposta = valor("rep-resp");
        if (estado === "RESPONDIDO" && !resposta) {
            aviso("Escreva uma resposta primeiro.", true);
            return false;
        }

        try {
            await actualizar(COLECCOES.REPORTES, reporte.id, {
                estado,
                resposta: resposta || "Resolvido.",
                dataResposta: agora()
            });

            // Reporte resolvido: o contentor volta ao estado normal
            if (estado === "RESOLVIDO" && reporte.contentorId) {
                await actualizar(COLECCOES.CONTENTORES, reporte.contentorId, { estado: "NORMAL" })
                    .catch(() => { /* o contentor pode já não existir */ });
            }

            aviso(estado === "RESOLVIDO"
                ? "Reporte resolvido — contentor marcado como NORMAL."
                : "Resposta enviada ao chefe.");
        } catch (erro) {
            console.error(erro);
            aviso("Erro ao guardar: " + erro.message, true);
            return false;
        }
    }

    const cancelar = observar(COLECCOES.REPORTES, dados => {
        lista = dados;
        desenhar();
        // Abre automaticamente o reporte escolhido no Painel de Controlo
        if (porAbrir) {
            const reporte = lista.find(r => r.id === porAbrir);
            porAbrir = null;
            if (reporte) detalhe(reporte);
        }
    }, erro => { caixaLista.innerHTML = erroLigacao(erro); });

    return { cancelar };
}
