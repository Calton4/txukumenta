/* ==========================================================================
   Chefes do Quarteirão
   --------------------------------------------------------------------------
   Ao criar um chefe são gravados, de uma só vez:
     1) a conta de acesso (colecção "usuarios", perfil CHEFE);
     2) o registo do chefe (colecção "chefes");
     3) os contentores indicados (colecção "contentores").
   É o mesmo comportamento da aplicação Android, para o chefe conseguir
   entrar na APK e reportar os seus contentores.
   ========================================================================== */

import { COLECCOES, observar, obterTodos, criar, actualizar, eliminar, PERFIL_CHEFE } from "../dados/repositorio.js";
import { ICONES } from "../ui/icones.js";
import { esc, ou, iniciais, valor, hoje, aviso, abrirModal, confirmar,
         semResultados, aCarregar, erroLigacao } from "../ui/componentes.js";

export const META = {
    titulo:    "Chefes do Quarteirão",
    subtitulo: "Responsáveis por quarteira e respectivos contentores"
};

export function montar(raiz) {
    let lista = [];
    let contentores = [];
    let procura = "";

    raiz.innerHTML = `
        <div class="card">
            <div class="card-search">
                <input class="inp-srch" id="procura" placeholder="Pesquisar chefe por nome, quarteira ou bairro...">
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
            .filter(c => !procura || [c.nome, c.quarteira, c.bairro, c.telefone]
                .some(campo => String(campo ?? "").toLowerCase().includes(procura)))
            .sort((a, b) => String(a.quarteira ?? "").localeCompare(String(b.quarteira ?? ""), "pt")
                         || String(a.nome ?? "").localeCompare(String(b.nome ?? ""), "pt"));
    }

    function desenhar() {
        const dados = visiveis();
        caixaContagem.textContent = `${dados.length} ${dados.length === 1 ? "chefe" : "chefes"}`;

        caixaLista.innerHTML = dados.length === 0
            ? semResultados(procura ? "Nenhum chefe encontrado." : "Nenhum chefe registado.")
            : dados.map(c => {
                const quantos = contentores.filter(ct => ct.chefeId === c.id).length;
                return `
                <div class="uitem">
                    <div class="uav">${esc(iniciais(c.nome))}</div>
                    <div class="uinfo">
                        <div class="uname">${esc(ou(c.nome))}</div>
                        <div class="umeta">
                            Quarteira: ${esc(ou(c.quarteira))} &nbsp;|&nbsp;
                            Bairro: ${esc(ou(c.bairro))} &nbsp;|&nbsp;
                            ${esc(ou(c.telefone, "sem telefone"))}
                        </div>
                        <span class="urole rc">CHEFE</span>
                        <span class="urole rn">${quantos} ${quantos === 1 ? "contentor" : "contentores"}</span>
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

    function formulario(chefe) {
        const novo = !chefe;
        abrirModal(novo ? "Adicionar chefe do quarteirão" : "Editar chefe", `
            <div class="fg">
                <label class="fl" for="ff-nome">Nome completo *</label>
                <input class="fi" id="ff-nome" value="${esc(chefe?.nome ?? "")}" placeholder="Nome do chefe">
            </div>
            ${novo ? `
            <div class="frow">
                <div class="fg">
                    <label class="fl" for="ff-user">Utilizador *</label>
                    <input class="fi" id="ff-user" placeholder="username da APK">
                </div>
                <div class="fg">
                    <label class="fl" for="ff-senha">Senha *</label>
                    <input class="fi" id="ff-senha" type="text" placeholder="senha de acesso">
                </div>
            </div>
            <p class="fajuda">Com estes dados o chefe entra na aplicação Android.</p>` : ""}
            <div class="frow">
                <div class="fg">
                    <label class="fl" for="ff-quart">Quarteira *</label>
                    <input class="fi" id="ff-quart" value="${esc(chefe?.quarteira ?? "")}" placeholder="A, B, C...">
                </div>
                <div class="fg">
                    <label class="fl" for="ff-bairro">Bairro</label>
                    <input class="fi" id="ff-bairro" value="${esc(chefe?.bairro ?? "")}" placeholder="Ex: Nhapossa">
                </div>
            </div>
            <div class="fg">
                <label class="fl" for="ff-tel">Telefone</label>
                <input class="fi" id="ff-tel" value="${esc(chefe?.telefone ?? "")}" placeholder="8X XXX XXXX">
            </div>
            ${novo ? `
            <div class="psec" style="margin-top:6px">Contentores do chefe</div>
            <p class="fajuda">Indique pelo menos um. Pode acrescentar outros depois na página Contentores.</p>
            ${[1, 2, 3].map(n => `
                <div class="frow">
                    <div class="fg">
                        <label class="fl" for="ff-cod${n}">Código ${n}</label>
                        <input class="fi" id="ff-cod${n}" placeholder="CT-00${n}">
                    </div>
                    <div class="fg">
                        <label class="fl" for="ff-loc${n}">Localização ${n}</label>
                        <input class="fi" id="ff-loc${n}" placeholder="Junto ao mercado">
                    </div>
                </div>`).join("")}
            ` : `<p class="fajuda">Os contentores deste chefe são geridos na página Contentores.</p>`}
        `, [
            { texto: "Cancelar", classe: "btn-s" },
            { texto: "Guardar",  classe: "btn-p", icone: ICONES.visto, accao: () => guardar(chefe) }
        ]);
    }

    async function guardar(chefe) {
        const nome      = valor("ff-nome");
        const quarteira = valor("ff-quart");
        const bairro    = valor("ff-bairro");
        const telefone  = valor("ff-tel");

        if (!nome || !quarteira) {
            aviso("Nome e quarteira são obrigatórios.", true);
            return false;
        }

        try {
            /* ---------------- Edição ---------------- */
            if (chefe) {
                await actualizar(COLECCOES.CHEFES, chefe.id, { nome, telefone, quarteira, bairro });

                // Mantém a conta de acesso e os contentores coerentes com o novo nome
                if (chefe.usuarioId) {
                    await actualizar(COLECCOES.USUARIOS, chefe.usuarioId, { nome, telefone })
                        .catch(() => { /* conta já não existe: segue em frente */ });
                }
                for (const contentor of contentores.filter(ct => ct.chefeId === chefe.id)) {
                    if (contentor.nomeChefe !== nome || contentor.quarteira !== quarteira) {
                        await actualizar(COLECCOES.CONTENTORES, contentor.id, { nomeChefe: nome, quarteira });
                    }
                }
                aviso("Chefe actualizado.");
                return;
            }

            /* ---------------- Criação ---------------- */
            const utilizador = valor("ff-user");
            const senha      = valor("ff-senha");
            if (!utilizador || !senha) {
                aviso("Utilizador e senha são obrigatórios.", true);
                return false;
            }

            const novosContentores = [1, 2, 3]
                .map(n => ({ codigo: valor(`ff-cod${n}`), localizacao: valor(`ff-loc${n}`) }))
                .filter(c => c.codigo !== "");

            if (novosContentores.length === 0) {
                aviso("Indique pelo menos um contentor.", true);
                return false;
            }

            const idUtilizador = await criar(COLECCOES.USUARIOS, {
                nome, username: utilizador, senha, telefone,
                perfil: PERFIL_CHEFE, ativo: true
            });

            const idChefe = await criar(COLECCOES.CHEFES, {
                usuarioId: idUtilizador, nome, telefone, quarteira, bairro,
                dataRegistro: hoje()
            });

            for (const contentor of novosContentores) {
                await criar(COLECCOES.CONTENTORES, {
                    chefeId: idChefe, nomeChefe: nome, quarteira,
                    codigo: contentor.codigo,
                    localizacao: contentor.localizacao || quarteira,
                    estado: "NORMAL"
                });
            }

            aviso(`Chefe criado com ${novosContentores.length} ${novosContentores.length === 1 ? "contentor" : "contentores"}.`);
        } catch (erro) {
            console.error(erro);
            aviso("Erro ao guardar: " + erro.message, true);
            return false;
        }
    }

    async function apagar(chefe) {
        if (!chefe) return;
        const meus = contentores.filter(ct => ct.chefeId === chefe.id);
        const confirmado = await confirmar("Eliminar chefe",
            `Eliminar "${ou(chefe.nome)}", a sua conta de acesso e ${meus.length} ${meus.length === 1 ? "contentor" : "contentores"} da quarteira ${ou(chefe.quarteira)}?`);
        if (!confirmado) return;

        try {
            const todos = await obterTodos(COLECCOES.CONTENTORES);
            for (const contentor of todos.filter(ct => ct.chefeId === chefe.id)) {
                await eliminar(COLECCOES.CONTENTORES, contentor.id);
            }
            if (chefe.usuarioId) {
                await eliminar(COLECCOES.USUARIOS, chefe.usuarioId).catch(() => {});
            }
            await eliminar(COLECCOES.CHEFES, chefe.id);
            aviso("Chefe eliminado.");
        } catch (erro) {
            aviso("Erro ao eliminar: " + erro.message, true);
        }
    }

    const cancelarChefes = observar(COLECCOES.CHEFES, dados => { lista = dados; desenhar(); },
        erro => { caixaLista.innerHTML = erroLigacao(erro); });
    const cancelarContentores = observar(COLECCOES.CONTENTORES, dados => { contentores = dados; desenhar(); });

    return {
        cancelar: () => { cancelarChefes?.(); cancelarContentores?.(); },
        adicionar: { texto: "Adicionar Chefe", accao: () => formulario(null) }
    };
}
