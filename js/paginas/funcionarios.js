/* ==========================================================================
   Funcionários — contas de acesso com perfil FUNCIONARIO
   ========================================================================== */

import { COLECCOES, observar, criar, actualizar, eliminar, PERFIL_FUNCIONARIO } from "../dados/repositorio.js";
import { ICONES } from "../ui/icones.js";
import { esc, ou, iniciais, valor, aviso, abrirModal, confirmar,
         semResultados, aCarregar, erroLigacao } from "../ui/componentes.js";

export const META = {
    titulo:    "Funcionários",
    subtitulo: "Contas de acesso dos funcionários da recolha"
};

export function montar(raiz) {
    let lista = [];
    let procura = "";

    raiz.innerHTML = `
        <div class="card">
            <div class="card-search">
                <input class="inp-srch" id="procura" placeholder="Pesquisar funcionário por nome, utilizador ou telefone...">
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

    function visiveis() {
        return lista
            .filter(f => !procura || [f.nome, f.username, f.telefone]
                .some(campo => String(campo ?? "").toLowerCase().includes(procura)))
            .sort((a, b) => String(a.nome ?? "").localeCompare(String(b.nome ?? ""), "pt"));
    }

    function desenhar() {
        const dados = visiveis();
        caixaContagem.textContent = `${dados.length} ${dados.length === 1 ? "funcionário" : "funcionários"}`;

        caixaLista.innerHTML = dados.length === 0
            ? semResultados(procura ? "Nenhum funcionário encontrado." : "Nenhum funcionário registado.")
            : dados.map(f => `
                <div class="uitem">
                    <div class="uav">${esc(iniciais(f.nome))}</div>
                    <div class="uinfo">
                        <div class="uname">${esc(ou(f.nome))}</div>
                        <div class="umeta">@${esc(ou(f.username, "sem utilizador"))} &nbsp;|&nbsp; ${esc(ou(f.telefone, "sem telefone"))}</div>
                        <span class="urole rf">FUNCIONÁRIO</span>
                    </div>
                    <div class="uacts">
                        <button class="bic be" data-editar="${esc(f.id)}" title="Editar">${ICONES.editar}</button>
                        <button class="bic bd" data-apagar="${esc(f.id)}" title="Eliminar">${ICONES.eliminar}</button>
                    </div>
                </div>`).join("");

        caixaLista.querySelectorAll("[data-editar]").forEach(botao =>
            botao.addEventListener("click", () => formulario(lista.find(f => f.id === botao.dataset.editar))));
        caixaLista.querySelectorAll("[data-apagar]").forEach(botao =>
            botao.addEventListener("click", () => apagar(lista.find(f => f.id === botao.dataset.apagar))));
    }

    function formulario(funcionario) {
        const novo = !funcionario;
        abrirModal(novo ? "Adicionar funcionário" : "Editar funcionário", `
            <div class="fg">
                <label class="fl" for="ff-nome">Nome completo *</label>
                <input class="fi" id="ff-nome" value="${esc(funcionario?.nome ?? "")}" placeholder="Nome do funcionário">
            </div>
            <div class="frow">
                <div class="fg">
                    <label class="fl" for="ff-user">Utilizador *</label>
                    <input class="fi" id="ff-user" value="${esc(funcionario?.username ?? "")}" placeholder="username">
                </div>
                <div class="fg">
                    <label class="fl" for="ff-tel">Telefone</label>
                    <input class="fi" id="ff-tel" value="${esc(funcionario?.telefone ?? "")}" placeholder="8X XXX XXXX">
                </div>
            </div>
            <div class="fg">
                <label class="fl" for="ff-senha">Senha ${novo ? "*" : ""}</label>
                <input class="fi" id="ff-senha" type="text" placeholder="${novo ? "Senha de acesso" : "Deixar vazio para manter a actual"}">
            </div>
        `, [
            { texto: "Cancelar", classe: "btn-s" },
            { texto: "Guardar",  classe: "btn-p", icone: ICONES.visto, accao: () => guardar(funcionario) }
        ]);
    }

    async function guardar(funcionario) {
        const nome       = valor("ff-nome");
        const utilizador = valor("ff-user");
        const senha      = valor("ff-senha");

        if (!nome || !utilizador) {
            aviso("Nome e utilizador são obrigatórios.", true);
            return false;
        }
        if (!funcionario && !senha) {
            aviso("Defina uma senha de acesso.", true);
            return false;
        }

        const dados = {
            nome, username: utilizador,
            telefone: valor("ff-tel"),
            perfil: PERFIL_FUNCIONARIO,
            ativo: true
        };
        if (senha) dados.senha = senha;

        try {
            if (funcionario) {
                await actualizar(COLECCOES.USUARIOS, funcionario.id, dados);
                aviso("Funcionário actualizado.");
            } else {
                await criar(COLECCOES.USUARIOS, dados);
                aviso("Funcionário adicionado.");
            }
        } catch (erro) {
            console.error(erro);
            aviso("Erro ao guardar: " + erro.message, true);
            return false;
        }
    }

    async function apagar(funcionario) {
        if (!funcionario) return;
        const confirmado = await confirmar("Eliminar funcionário",
            `Tem a certeza que pretende eliminar "${ou(funcionario.nome)}"? A conta de acesso deixa de funcionar.`);
        if (!confirmado) return;
        try {
            await eliminar(COLECCOES.USUARIOS, funcionario.id);
            aviso("Funcionário eliminado.");
        } catch (erro) {
            aviso("Erro ao eliminar: " + erro.message, true);
        }
    }

    const cancelar = observar(COLECCOES.USUARIOS, dados => {
        lista = dados.filter(u => u.perfil === PERFIL_FUNCIONARIO);
        desenhar();
    }, erro => { caixaLista.innerHTML = erroLigacao(erro); });

    return {
        cancelar,
        adicionar: { texto: "Adicionar Funcionário", accao: () => formulario(null) }
    };
}
