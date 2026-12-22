/* ==========================================================================
   Componentes de interface partilhados:
   avisos flutuantes, janelas modais, estados, datas e utilitários de texto.
   ========================================================================== */

import { ICONES } from "./icones.js";

/* ----------------------------- Texto ------------------------------ */

/** Escapa texto vindo da base de dados antes de o inserir no HTML. */
export function esc(valor) {
    return String(valor ?? "")
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Mostra uma alternativa quando o campo vem vazio da base de dados. */
export function ou(valor, alternativa = "—") {
    const texto = String(valor ?? "").trim();
    return texto === "" ? alternativa : texto;
}

/** Iniciais para o avatar: "Carlos Macuacua" → "CM" */
export function iniciais(nome) {
    return (nome || "?").trim().split(/\s+/).map(p => p[0]).slice(0, 2).join("").toUpperCase();
}

export function valor(id) {
    const campo = document.getElementById(id);
    return campo ? campo.value.trim() : "";
}

/* ----------------------------- Datas ------------------------------ */

/** Converte "dd/MM/yyyy HH:mm" (formato gravado pela APK) em tempo. */
export function dataEmMilissegundos(texto) {
    const partes = String(texto ?? "").trim()
        .match(/^(\d{2})\/(\d{2})\/(\d{4})(?:[\s,]+(\d{2}):(\d{2}))?/);
    if (!partes) return 0;
    const [, dia, mes, ano, hora = "00", minuto = "00"] = partes;
    return new Date(+ano, +mes - 1, +dia, +hora, +minuto).getTime();
}

/** Ordena do mais recente para o mais antigo, por um campo de data em texto. */
export function maisRecentePrimeiro(campo) {
    return (a, b) => dataEmMilissegundos(b[campo]) - dataEmMilissegundos(a[campo]);
}

/** Data e hora actuais no formato usado pela aplicação Android. */
export function agora() {
    const d = new Date(), dois = n => String(n).padStart(2, "0");
    return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()} ${dois(d.getHours())}:${dois(d.getMinutes())}`;
}

export function hoje() {
    const d = new Date(), dois = n => String(n).padStart(2, "0");
    return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/* ---------------------------- Estados ----------------------------- */

const CLASSE_ESTADO = {
    PENDENTE:   "bp",
    RESPONDIDO: "ba",
    RESPONDIDA: "ba",
    RESOLVIDO:  "br",
    NORMAL:     "br",
    CHEIO:      "bp",
    DANIFICADO: "bp"
};

export function selo(estado, alternativa = "PENDENTE") {
    const texto = ou(estado, alternativa);
    return `<span class="badge ${CLASSE_ESTADO[texto] ?? "br"}">${esc(texto)}</span>`;
}

/* ------------------------- Blocos de lista ------------------------ */

export function semResultados(mensagem) {
    return `<div class="empty">${ICONES.vazio}${esc(mensagem)}</div>`;
}

export function aCarregar(mensagem = "A carregar...") {
    return `<div class="loading"><div class="spin spin-vd"></div>${esc(mensagem)}</div>`;
}

export function erroLigacao(erro) {
    return `<div class="erro-ligacao">
        <strong>Não foi possível ler os dados do Firebase.</strong>
        ${esc(erro?.message ?? erro)}<br>
        Verifique a ligação à internet e as regras do Firestore.
    </div>`;
}

/* ----------------------------- Avisos ----------------------------- */

let temporizador = null;

export function aviso(mensagem, erro = false) {
    const caixa = document.getElementById("toast");
    if (!caixa) return;
    caixa.innerHTML = (erro ? ICONES.alerta : ICONES.visto) + `<span>${esc(mensagem)}</span>`;
    caixa.classList.toggle("err", erro);
    caixa.classList.add("show");
    clearTimeout(temporizador);
    temporizador = setTimeout(() => caixa.classList.remove("show"), 3500);
}

/* ----------------------------- Modais ----------------------------- */

/**
 * Abre a janela modal partilhada.
 * @param {string} titulo
 * @param {string} corpoHtml
 * @param {Array<{texto:string, classe?:string, icone?:string, accao?:Function, fechar?:boolean}>} botoes
 */
export function abrirModal(titulo, corpoHtml, botoes = []) {
    document.getElementById("mf-title").textContent = titulo;
    document.getElementById("mf-body").innerHTML    = corpoHtml;

    const rodape = document.getElementById("mf-foot");
    rodape.innerHTML = "";

    botoes.forEach(definicao => {
        const botao = document.createElement("button");
        botao.className = `btn ${definicao.classe ?? "btn-s"}`;
        botao.innerHTML = (definicao.icone ?? "") + `<span>${esc(definicao.texto)}</span>`;
        botao.addEventListener("click", async () => {
            botao.disabled = true;
            try {
                if (definicao.accao) {
                    const resultado = await definicao.accao();
                    if (resultado === false) return;      // a acção pediu para manter aberto
                }
                if (definicao.fechar !== false) fecharModal();
            } finally {
                botao.disabled = false;
            }
        });
        rodape.appendChild(botao);
    });

    document.getElementById("ov-form").classList.add("open");
    const primeiro = document.querySelector("#mf-body input, #mf-body select, #mf-body textarea");
    if (primeiro) primeiro.focus();
}

export function fecharModal() {
    document.getElementById("ov-form").classList.remove("open");
}

/** Pergunta de confirmação. Devolve uma promessa com true/false. */
export function confirmar(titulo, mensagem, textoBotao = "Eliminar") {
    return new Promise(resolver => {
        abrirModal(titulo, `<p style="font-size:13.5px;color:var(--ts);line-height:1.55">${esc(mensagem)}</p>`, [
            { texto: "Cancelar",  classe: "btn-s", accao: () => resolver(false) },
            { texto: textoBotao,  classe: "btn-d", icone: ICONES.eliminar, accao: () => resolver(true) }
        ]);
    });
}
