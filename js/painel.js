/* ==========================================================================
   Txukumeta — Painel de Administração
   --------------------------------------------------------------------------
   Arranque, barra lateral, navegação entre páginas e contadores do menu.

   Endereços das páginas (ficam na barra do navegador e podem ser guardados
   nos favoritos):
     #/painel
     #/funcionarios
     #/chefes
     #/contentores?estado=CHEIO
     #/reportes?estado=PENDENTE
     #/reclamacoes?estado=PENDENTE
     #/perfil
   ========================================================================== */

import { COLECCOES, observar } from "./dados/repositorio.js";
import { ICONES } from "./ui/icones.js";
import { iniciais, fecharModal, aviso } from "./ui/componentes.js";
import * as sessao from "./sessao.js";

import * as pagPainel       from "./paginas/painel.js";
import * as pagFuncionarios from "./paginas/funcionarios.js";
import * as pagChefes       from "./paginas/chefes.js";
import * as pagContentores  from "./paginas/contentores.js";
import * as pagReportes     from "./paginas/reportes.js";
import * as pagReclamacoes  from "./paginas/reclamacoes.js";
import * as pagPerfil       from "./paginas/perfil.js";

/** Páginas do painel, pela ordem em que aparecem na barra lateral. */
const PAGINAS = [
    { id:"painel",       grupo:"Principal", nome:"Painel de Controlo",   icone:ICONES.painel,     modulo:pagPainel },
    { id:"funcionarios", grupo:"Gestão",    nome:"Funcionários",         icone:ICONES.utilizador, modulo:pagFuncionarios },
    { id:"chefes",       grupo:"Gestão",    nome:"Chefes do Quarteirão", icone:ICONES.equipa,     modulo:pagChefes },
    { id:"contentores",  grupo:"Gestão",    nome:"Contentores",          icone:ICONES.contentor,  modulo:pagContentores },
    { id:"reportes",     grupo:"Gestão",    nome:"Reportes",             icone:ICONES.documento,  modulo:pagReportes,    badge:"reportes" },
    { id:"reclamacoes",  grupo:"Gestão",    nome:"Reclamações",          icone:ICONES.carta,      modulo:pagReclamacoes, badge:"reclamacoes" },
    { id:"perfil",       grupo:"Conta",     nome:"Meu Perfil",           icone:ICONES.utilizador, modulo:pagPerfil }
];

window.__painelArrancou = true;   // avisa o aviso de recurso do painel.html

const conteudo = document.getElementById("conteudo");
const botaoTopo = document.getElementById("btn-add");

let limparPagina = null;

/* ------------------------------------------------------------------ */
/* Arranque                                                            */
/* ------------------------------------------------------------------ */

const dadosSessao = sessao.activa();
if (!dadosSessao) {
    location.replace("login.html");
} else {
    document.getElementById("sb-nome").textContent = dadosSessao.nome || "Administrador";
    document.getElementById("sb-av").textContent   = iniciais(dadosSessao.nome);
    document.getElementById("sb-icon").innerHTML   = ICONES.marca;
    document.getElementById("btn-sair").innerHTML  = ICONES.sair;
    document.getElementById("btn-menu").innerHTML  = ICONES.menu;
    document.getElementById("mf-close").innerHTML  = ICONES.fechar;

    construirMenu();
    ligarAccoes();
    contadoresDoMenu();

    if (!location.hash.startsWith("#/")) location.hash = "#/painel";
    else abrirPaginaDoEndereco();
}

/* ------------------------------------------------------------------ */
/* Barra lateral                                                       */
/* ------------------------------------------------------------------ */

function construirMenu() {
    const nav = document.getElementById("nav");
    let grupoActual = "";

    nav.innerHTML = PAGINAS.map(pagina => {
        const cabecalho = pagina.grupo !== grupoActual
            ? `<div class="nav-lbl">${(grupoActual = pagina.grupo)}</div>` : "";
        return cabecalho + `
            <a class="nav-item" href="#/${pagina.id}" data-pagina="${pagina.id}">
                ${pagina.icone}<span>${pagina.nome}</span>
                ${pagina.badge ? `<span class="nav-badge" id="badge-${pagina.badge}" hidden>0</span>` : ""}
            </a>`;
    }).join("");
}

function ligarAccoes() {
    document.getElementById("btn-sair").addEventListener("click", () => {
        sessao.terminar();
        location.replace("login.html");
    });

    const barra = document.getElementById("sidebar");
    document.getElementById("btn-menu").addEventListener("click", () => barra.classList.toggle("aberta"));
    document.getElementById("nav").addEventListener("click", () => barra.classList.remove("aberta"));

    document.getElementById("mf-close").addEventListener("click", fecharModal);
    document.getElementById("ov-form").addEventListener("click", evento => {
        if (evento.target.id === "ov-form") fecharModal();
    });
    document.addEventListener("keydown", evento => {
        if (evento.key === "Escape") fecharModal();
    });

    window.addEventListener("hashchange", abrirPaginaDoEndereco);
}

/** Contadores vermelhos no menu: reportes e reclamações por responder. */
function contadoresDoMenu() {
    const actualizar = (id, total) => {
        const marca = document.getElementById(`badge-${id}`);
        if (!marca) return;
        marca.textContent = total;
        marca.hidden = total === 0;
    };

    observar(COLECCOES.REPORTES, lista =>
        actualizar("reportes", lista.filter(r => (r.estado ?? "PENDENTE") === "PENDENTE").length),
        () => actualizar("reportes", 0));

    observar(COLECCOES.RECLAMACOES, lista =>
        actualizar("reclamacoes", lista.filter(r => (r.estado ?? "PENDENTE") === "PENDENTE").length),
        () => actualizar("reclamacoes", 0));
}

/* ------------------------------------------------------------------ */
/* Navegação                                                           */
/* ------------------------------------------------------------------ */

/** "#/contentores?estado=CHEIO" → { id:"contentores", parametros:{estado:"CHEIO"} } */
function lerEndereco() {
    const endereco = location.hash.replace(/^#\/?/, "");
    const [nome, consulta = ""] = endereco.split("?");
    const parametros = {};
    new URLSearchParams(consulta).forEach((valor, chave) => { parametros[chave] = valor; });
    const pagina = PAGINAS.find(p => p.id === nome) ?? PAGINAS[0];
    return { pagina, parametros };
}

function abrirPaginaDoEndereco() {
    if (!sessao.activa()) { location.replace("login.html"); return; }

    const { pagina, parametros } = lerEndereco();

    if (limparPagina) { limparPagina(); limparPagina = null; }
    fecharModal();
    conteudo.innerHTML = "";

    const resultado = pagina.modulo.montar(conteudo, parametros) ?? {};
    limparPagina = resultado.cancelar ?? null;

    /* Título e subtítulo no topo */
    const meta = pagina.modulo.META ?? {};
    document.getElementById("pg-title").textContent = meta.titulo ?? pagina.nome;
    document.getElementById("pg-sub").textContent   = meta.subtitulo ?? "";

    /* Botão de acção do topo (quando a página o pedir) */
    if (resultado.adicionar) {
        botaoTopo.hidden = false;
        botaoTopo.innerHTML = ICONES.mais + `<span>${resultado.adicionar.texto}</span>`;
        botaoTopo.onclick = resultado.adicionar.accao;
    } else {
        botaoTopo.hidden = true;
        botaoTopo.onclick = null;
    }

    /* Item activo na barra lateral */
    document.querySelectorAll(".nav-item").forEach(item =>
        item.classList.toggle("active", item.dataset.pagina === pagina.id));

    window.scrollTo({ top: 0 });
}

/* Disponível para as páginas que precisem de navegar (quadrados do painel) */
export function irPara(endereco) { location.hash = endereco; }

/* Mensagem de boas-vindas discreta na primeira abertura da sessão */
if (dadosSessao && !sessionStorage.getItem("txuk_saudacao")) {
    sessionStorage.setItem("txuk_saudacao", "1");
    setTimeout(() => aviso(`Bem-vindo, ${dadosSessao.nome || "Administrador"}.`), 600);
}
