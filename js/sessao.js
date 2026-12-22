/* ==========================================================================
   Sessão do administrador (guardada no navegador)
   Usa a mesma chave da versão anterior do painel: "txuk_admin".
   ========================================================================== */

const CHAVE = "txuk_admin";

export function guardar(utilizador) {
    localStorage.setItem(CHAVE, JSON.stringify({
        id:       utilizador.id,
        nome:     utilizador.nome ?? "",
        username: utilizador.username ?? "",
        telefone: utilizador.telefone ?? "",
        perfil:   "ADMIN",
        entradaEm: Date.now()
    }));
}

export function activa() {
    try {
        const sessao = JSON.parse(localStorage.getItem(CHAVE));
        return sessao && sessao.perfil === "ADMIN" ? sessao : null;
    } catch {
        return null;
    }
}

export function actualizar(campos) {
    const sessao = activa();
    if (!sessao) return;
    localStorage.setItem(CHAVE, JSON.stringify({ ...sessao, ...campos, perfil: "ADMIN" }));
}

export function terminar() {
    localStorage.removeItem(CHAVE);
}
