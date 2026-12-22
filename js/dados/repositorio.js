/* ==========================================================================
   Repositório de dados — Firestore do projecto txukumenta
   --------------------------------------------------------------------------
   Camada única de acesso aos dados. As páginas do painel nunca falam
   directamente com o Firebase: usam sempre as funções deste ficheiro.

   Colecções (as mesmas da aplicação Android):
     usuarios · chefes · contentores · reportes · reclamacoes
   ========================================================================== */

import {
    initializeApp, getFirestore, collection, doc,
    getDocs, getDoc, onSnapshot, addDoc, updateDoc, deleteDoc,
    query, where, serverTimestamp
} from "./firebase-sdk.js";
import { configFirebase } from "../config/firebase-config.js";

export const COLECCOES = {
    USUARIOS:    "usuarios",
    CHEFES:      "chefes",
    CONTENTORES: "contentores",
    REPORTES:    "reportes",
    RECLAMACOES: "reclamacoes"
};

export const PERFIL_ADMIN       = "ADMIN";
export const PERFIL_CHEFE       = "CHEFE";
export const PERFIL_FUNCIONARIO = "FUNCIONARIO";

const bd = getFirestore(initializeApp(configFirebase));

/* ------------------------------------------------------------------ */
/* Leitura                                                             */
/* ------------------------------------------------------------------ */

/**
 * Observa uma colecção em tempo real.
 * @param {string} coleccao
 * @param {(documentos:Array)=>void} aoMudar
 * @param {(erro:Error)=>void} [aoFalhar]
 * @returns {Function} função que cancela a observação
 */
export function observar(coleccao, aoMudar, aoFalhar) {
    return onSnapshot(
        collection(bd, coleccao),
        instantaneo => aoMudar(instantaneo.docs.map(d => ({ id: d.id, ...d.data() }))),
        erro => {
            console.error(`Erro a ler a colecção "${coleccao}":`, erro);
            if (aoFalhar) aoFalhar(erro);
        }
    );
}

export async function obterTodos(coleccao) {
    const instantaneo = await getDocs(collection(bd, coleccao));
    return instantaneo.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function obter(coleccao, id) {
    const documento = await getDoc(doc(bd, coleccao, id));
    return documento.exists() ? { id: documento.id, ...documento.data() } : null;
}

/* ------------------------------------------------------------------ */
/* Escrita                                                             */
/* ------------------------------------------------------------------ */

export async function criar(coleccao, dados) {
    const referencia = await addDoc(collection(bd, coleccao), {
        ...dados, criadoEm: serverTimestamp()
    });
    return referencia.id;
}

export async function actualizar(coleccao, id, dados) {
    await updateDoc(doc(bd, coleccao, id), dados);
}

export async function eliminar(coleccao, id) {
    await deleteDoc(doc(bd, coleccao, id));
}

/* ------------------------------------------------------------------ */
/* Acesso ao painel                                                    */
/* ------------------------------------------------------------------ */

/**
 * Procura o administrador pelo nome de utilizador e confirma a senha.
 * Só contas com perfil ADMIN entram neste painel.
 * @returns {Promise<{ok:boolean, utilizador?:object, motivo?:string}>}
 */
export async function autenticar(username, senha) {
    const consulta = query(
        collection(bd, COLECCOES.USUARIOS),
        where("username", "==", username),
        where("perfil",   "==", PERFIL_ADMIN)
    );
    const instantaneo = await getDocs(consulta);

    if (instantaneo.empty) {
        return { ok: false, motivo: "Utilizador não encontrado ou sem permissão de administrador." };
    }

    const documento  = instantaneo.docs[0];
    const utilizador = { id: documento.id, ...documento.data() };

    if (utilizador.senha !== senha) {
        return { ok: false, motivo: "Senha incorrecta." };
    }
    if (utilizador.ativo === false) {
        return { ok: false, motivo: "Conta desactivada. Contacte o suporte." };
    }
    return { ok: true, utilizador };
}
