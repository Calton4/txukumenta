/* ==========================================================================
   Ponto único de carregamento do SDK Web do Firebase (versão 10.12.0).
   Todos os outros ficheiros importam a partir daqui — assim, para mudar de
   versão do SDK só é preciso alterar este ficheiro.
   ========================================================================== */

export { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";

export {
    getFirestore, collection, doc,
    getDocs, getDoc, onSnapshot,
    addDoc, updateDoc, deleteDoc,
    query, where, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
