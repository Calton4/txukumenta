/* ==========================================================================
   Painel de Controlo
   --------------------------------------------------------------------------
   Cada cartão de número é clicável e abre a página correspondente, já
   filtrada pelo estado que representa.
   ========================================================================== */

import { COLECCOES, observar, PERFIL_FUNCIONARIO } from "../dados/repositorio.js";
import { ICONES } from "../ui/icones.js";
import { esc, ou, selo, semResultados, aCarregar, erroLigacao, maisRecentePrimeiro } from "../ui/componentes.js";

export const META = {
    titulo:    "Painel de Controlo",
    subtitulo: "Visão geral do sistema, em tempo real"
};

/** Cartões: chave do contador, rótulo, cor, ícone e destino ao clicar. */
const CARTOES = [
    { chave:"contentores",  rotulo:"Contentores",       cor:"g",   icone:ICONES.grelha,     destino:"#/contentores" },
    { chave:"cheios",       rotulo:"Cheios",            cor:"red", icone:ICONES.raio,       destino:"#/contentores?estado=CHEIO" },
    { chave:"danificados",  rotulo:"Danificados",       cor:"ora", icone:ICONES.alerta,     destino:"#/contentores?estado=DANIFICADO" },
    { chave:"repPendentes", rotulo:"Reportes pendentes",cor:"red", icone:ICONES.relogio,    destino:"#/reportes?estado=PENDENTE" },
    { chave:"reportes",     rotulo:"Reportes",          cor:"ora", icone:ICONES.documento,  destino:"#/reportes" },
    { chave:"recPendentes", rotulo:"Reclamações por responder", cor:"red", icone:ICONES.carta, destino:"#/reclamacoes?estado=PENDENTE" },
    { chave:"chefes",       rotulo:"Chefes",            cor:"g",   icone:ICONES.equipa,     destino:"#/chefes" },
    { chave:"funcionarios", rotulo:"Funcionários",      cor:"az",  icone:ICONES.utilizador, destino:"#/funcionarios" }
];

export function montar(raiz) {
    raiz.innerHTML = `
        <div class="stats">
            ${CARTOES.map(c => `
                <button type="button" class="stat ${c.cor}" data-destino="${c.destino}" title="Abrir ${esc(c.rotulo)}">
                    <div class="stat-ic">${c.icone}</div>
                    <div class="stat-v" data-chave="${c.chave}">—</div>
                    <div class="stat-l">${esc(c.rotulo)}</div>
                    <div class="stat-go">abrir ${ICONES.seta}</div>
                </button>`).join("")}
        </div>

        <div class="sec-hd">
            <div>
                <div class="sec-t">Últimos reportes</div>
                <div class="sec-s">Actualizado em tempo real a partir do Firebase</div>
            </div>
            <button class="btn-ver" id="btn-ver-reportes">Ver todos</button>
        </div>
        <div class="card"><div class="rlist" id="ultimos-reportes">${aCarregar()}</div></div>
    `;

    raiz.querySelectorAll(".stat").forEach(cartao =>
        cartao.addEventListener("click", () => { location.hash = cartao.dataset.destino; }));

    raiz.querySelector("#btn-ver-reportes")
        .addEventListener("click", () => { location.hash = "#/reportes"; });

    const escrever = (chave, valor) => {
        const alvo = raiz.querySelector(`[data-chave="${chave}"]`);
        if (alvo) alvo.textContent = String(valor);
    };

    const listaReportes = raiz.querySelector("#ultimos-reportes");

    const cancelar = [
        /* Contentores: o estado é actualizado pela APK a cada reporte */
        observar(COLECCOES.CONTENTORES, lista => {
            escrever("contentores", lista.length);
            escrever("cheios",      lista.filter(c => c.estado === "CHEIO").length);
            escrever("danificados", lista.filter(c => c.estado === "DANIFICADO").length);
        }, () => { escrever("contentores", "!"); escrever("cheios", "!"); escrever("danificados", "!"); }),

        observar(COLECCOES.REPORTES, lista => {
            escrever("reportes",     lista.length);
            escrever("repPendentes", lista.filter(r => (r.estado ?? "PENDENTE") === "PENDENTE").length);

            const recentes = [...lista].sort(maisRecentePrimeiro("dataReporte")).slice(0, 5);
            listaReportes.innerHTML = recentes.length
                ? recentes.map(linhaReporte).join("")
                : semResultados("Ainda não há reportes.");
            listaReportes.querySelectorAll("[data-id]").forEach(linha =>
                linha.addEventListener("click", () => {
                    location.hash = `#/reportes?aberto=${encodeURIComponent(linha.dataset.id)}`;
                }));
        }, erro => { listaReportes.innerHTML = erroLigacao(erro); escrever("reportes", "!"); escrever("repPendentes", "!"); }),

        observar(COLECCOES.RECLAMACOES, lista =>
            escrever("recPendentes", lista.filter(r => (r.estado ?? "PENDENTE") === "PENDENTE").length),
            () => escrever("recPendentes", "!")),

        observar(COLECCOES.CHEFES, lista => escrever("chefes", lista.length),
            () => escrever("chefes", "!")),

        observar(COLECCOES.USUARIOS, lista =>
            escrever("funcionarios", lista.filter(u => u.perfil === PERFIL_FUNCIONARIO).length),
            () => escrever("funcionarios", "!"))
    ];

    return { cancelar: () => cancelar.forEach(f => f && f()) };
}

function linhaReporte(r) {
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
                <div class="rtipo">${esc(ou(r.tipoReporte))} &nbsp;·&nbsp; ${esc(ou(r.dataReporte))}</div>
            </div>
        </div>`;
}
