/* ==========================================================================
   Ecrã de acesso — só entram contas com perfil ADMIN
   ========================================================================== */

import { autenticar } from "./dados/repositorio.js";
import { ICONES } from "./ui/icones.js";
import * as sessao from "./sessao.js";

window.__acessoArrancou = true;   // avisa o aviso de recurso do login.html

const form    = document.getElementById("form-acesso");
const botao   = document.getElementById("btn-entrar");
const erro    = document.getElementById("msg-erro");
const campoUtilizador = document.getElementById("inp-user");
const campoSenha      = document.getElementById("inp-senha");

/* Ícones */
document.getElementById("selo-admin").innerHTML = ICONES.escudo + "Acesso Administrador";
document.getElementById("ic-user").innerHTML    = ICONES.utilizador;
document.getElementById("ic-lock").innerHTML    = ICONES.cadeado;
document.getElementById("btn-olho").innerHTML   = ICONES.olho;
estadoNormal();

/* Se já houver sessão, segue directo para o painel */
if (sessao.activa()) location.replace("painel.html");

document.getElementById("btn-olho").addEventListener("click", () => {
    campoSenha.type = campoSenha.type === "password" ? "text" : "password";
});

form.addEventListener("submit", async evento => {
    evento.preventDefault();

    const utilizador = campoUtilizador.value.trim();
    const senha      = campoSenha.value.trim();

    if (!utilizador || !senha) {
        mostrarErro("Preencha todos os campos.");
        return;
    }

    erro.hidden = true;
    botao.disabled = true;
    botao.innerHTML = `<div class="spin"></div><span>A entrar...</span>`;

    try {
        const resultado = await autenticar(utilizador, senha);
        if (!resultado.ok) {
            mostrarErro(resultado.motivo);
            estadoNormal();
            return;
        }
        sessao.guardar(resultado.utilizador);
        location.href = "painel.html";
    } catch (falha) {
        console.error(falha);
        mostrarErro("Não foi possível ligar ao Firebase. Verifique a internet e tente novamente.");
        estadoNormal();
    }
});

function estadoNormal() {
    botao.disabled = false;
    botao.innerHTML = ICONES.entrar + "<span>Entrar</span>";
}

function mostrarErro(mensagem) {
    erro.innerHTML = ICONES.alerta + `<span>${mensagem}</span>`;
    erro.hidden = false;
}
