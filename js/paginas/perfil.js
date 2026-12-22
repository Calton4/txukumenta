/* ==========================================================================
   Meu Perfil — dados da conta de administrador
   ========================================================================== */

import { COLECCOES, obter, actualizar } from "../dados/repositorio.js";
import { ICONES } from "../ui/icones.js";
import { esc, ou, iniciais, valor, aviso } from "../ui/componentes.js";
import * as sessao from "../sessao.js";

export const META = {
    titulo:    "Meu Perfil",
    subtitulo: "Dados da conta de administrador"
};

export function montar(raiz) {
    const dados = sessao.activa();

    raiz.innerHTML = `
        <div class="pcard">
            <div class="phd">
                <div class="pav" id="p-av">${esc(iniciais(dados?.nome))}</div>
                <div>
                    <strong id="p-nome">${esc(ou(dados?.nome, "Administrador"))}</strong>
                    <span>Perfil: ADMIN &nbsp;·&nbsp; @${esc(ou(dados?.username, "—"))}</span>
                </div>
            </div>

            <div class="pbody">
                <div class="psec">Dados pessoais</div>
                <div class="fg">
                    <label class="fl" for="pi-nome">Nome completo *</label>
                    <input class="fi" id="pi-nome" value="${esc(dados?.nome ?? "")}" placeholder="Nome completo">
                </div>
                <div class="frow">
                    <div class="fg">
                        <label class="fl" for="pi-util">Utilizador</label>
                        <input class="fi" id="pi-util" value="${esc(dados?.username ?? "")}" readonly>
                    </div>
                    <div class="fg">
                        <label class="fl" for="pi-tel">Telefone</label>
                        <input class="fi" id="pi-tel" value="${esc(dados?.telefone ?? "")}" placeholder="+258 8X XXX XXXX">
                    </div>
                </div>

                <div class="psec" style="margin-top:18px">Alterar senha (opcional)</div>
                <div class="frow">
                    <div class="fg">
                        <label class="fl" for="pi-senha-ant">Senha actual</label>
                        <input class="fi" id="pi-senha-ant" type="password" placeholder="••••••••" autocomplete="current-password">
                    </div>
                    <div class="fg">
                        <label class="fl" for="pi-senha-nov">Nova senha</label>
                        <input class="fi" id="pi-senha-nov" type="password" placeholder="••••••••" autocomplete="new-password">
                    </div>
                </div>
            </div>

            <div class="pfoot">
                <button class="btn btn-p" id="btn-guardar" style="width:100%">
                    ${ICONES.visto}<span>Guardar alterações</span>
                </button>
            </div>
        </div>`;

    raiz.querySelector("#btn-guardar").addEventListener("click", guardar);

    async function guardar() {
        const nome     = valor("pi-nome");
        const telefone = valor("pi-tel");
        const senhaAnterior = valor("pi-senha-ant");
        const senhaNova     = valor("pi-senha-nov");

        if (!nome) {
            aviso("O nome é obrigatório.", true);
            return;
        }

        const alteracoes = { nome, telefone };

        try {
            if (senhaNova) {
                const registo = await obter(COLECCOES.USUARIOS, dados.id);
                if (!registo) {
                    aviso("Conta não encontrada no Firebase.", true);
                    return;
                }
                if (registo.senha !== senhaAnterior) {
                    aviso("A senha actual não está correcta.", true);
                    return;
                }
                alteracoes.senha = senhaNova;
            }

            await actualizar(COLECCOES.USUARIOS, dados.id, alteracoes);
            sessao.actualizar({ nome, telefone });

            document.getElementById("sb-nome").textContent = nome;
            document.getElementById("sb-av").textContent   = iniciais(nome);
            raiz.querySelector("#p-nome").textContent      = nome;
            raiz.querySelector("#p-av").textContent        = iniciais(nome);
            raiz.querySelector("#pi-senha-ant").value      = "";
            raiz.querySelector("#pi-senha-nov").value      = "";

            aviso(senhaNova ? "Perfil e senha actualizados." : "Perfil actualizado.");
        } catch (erro) {
            console.error(erro);
            aviso("Erro ao guardar: " + erro.message, true);
        }
    }

    return {};
}
