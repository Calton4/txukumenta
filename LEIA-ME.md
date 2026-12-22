# Txukumeta — Painel de Administração (web)

Painel de administração do sistema de gestão de resíduos sólidos **Txukumeta**,
em **HTML, CSS e JavaScript** — sem npm, sem compilação. Abre-se no VS Code e
corre no navegador.

Está ligado ao **mesmo Firebase da aplicação Android** (projecto `txukumenta`),
por isso mostra os dados já cadastrados na APK: utilizadores, chefes do
quarteirão, contentores, reportes e reclamações. Tudo em tempo real: um reporte
enviado pelo telemóvel aparece no painel sem ser preciso recarregar a página.

---

## 1. Abrir no VS Code

1. Abra a pasta `txukumenta-web` no VS Code (*Ficheiro → Abrir pasta...*).
2. Instale a extensão **Live Server** (autor: Ritwick Dey), se ainda não a tiver.
3. Clique com o botão direito em `index.html` → **Open with Live Server**.

> **Não abra o `index.html` com duplo clique.** O projecto usa módulos de
> JavaScript (`import`/`export`), que os navegadores só carregam através de um
> servidor (`http://`) e nunca por `file://`.

Alternativas, no terminal do VS Code:

```bash
python -m http.server 5500      # Python
npx serve .                     # Node.js
```

## 2. Entrar

Use o **utilizador e a senha de administrador que já tem no Firebase**
(documento da colecção `usuarios` com `perfil: "ADMIN"`) — os mesmos da APK.

Só contas com `perfil: "ADMIN"` entram. Um chefe ou funcionário recebe a
mensagem *"Utilizador não encontrado ou sem permissão de administrador."*

## 3. As três páginas

| Ficheiro | Para que serve |
|----------|----------------|
| `index.html` | Apresentação do sistema — é por aqui que se começa |
| `login.html` | Acesso do administrador |
| `painel.html` | Painel de administração |

## 4. O que o painel faz

**Painel de Controlo** — oito cartões com os números do sistema. **Cada cartão
é clicável** e abre a página respectiva já filtrada:

| Cartão | Abre |
|--------|------|
| Contentores | todos os contentores |
| Cheios | contentores no estado CHEIO |
| Danificados | contentores no estado DANIFICADO |
| Reportes pendentes | reportes por responder |
| Reportes | todos os reportes |
| Reclamações por responder | reclamações pendentes |
| Chefes | chefes do quarteirão |
| Funcionários | funcionários |

Por baixo ficam os últimos reportes; clicar num abre logo o detalhe.

**Funcionários** — criar, editar e eliminar contas com perfil `FUNCIONARIO`.

**Chefes do Quarteirão** — ao criar um chefe são gravados de uma só vez: a conta
de acesso à APK (`usuarios`, perfil `CHEFE`), o registo do chefe (`chefes`) e os
contentores indicados (`contentores`). É o mesmo comportamento da aplicação
Android. Ao eliminar um chefe, a conta e os contentores dele são removidos.

**Contentores** — lista com procura e filtro por estado; criar, editar e
eliminar. O estado é o mesmo que a APK actualiza a cada reporte.

**Reportes** — procura e filtro por estado, detalhe com fotografia, resposta ao
chefe e marcação como resolvido. Quando um reporte é dado como resolvido, o
contentor volta ao estado `NORMAL`.

**Reclamações** — procura, filtro e resposta ao chefe.

**Meu Perfil** — nome, telefone e mudança de senha (pede a senha actual).

Os endereços ficam na barra do navegador e podem ser guardados nos favoritos:
`painel.html#/contentores?estado=CHEIO`, `painel.html#/reportes?estado=PENDENTE`…

## 5. Estrutura dos ficheiros

```
txukumenta-web/
├── index.html                      apresentação do sistema
├── login.html                      acesso do administrador
├── painel.html                     estrutura do painel
├── txlogo.png                      logótipo
├── css/estilo.css                  todo o aspecto visual
└── js/
    ├── painel.js                   arranque, barra lateral e navegação
    ├── login.js                    ecrã de acesso
    ├── sessao.js                   sessão guardada no navegador
    ├── config/firebase-config.js   ← credenciais do Firebase
    ├── dados/
    │   ├── firebase-sdk.js         carregamento do SDK do Firebase
    │   └── repositorio.js          leitura e escrita no Firestore
    ├── ui/
    │   ├── componentes.js          avisos, modais, datas, estados
    │   └── icones.js               ícones SVG
    └── paginas/
        ├── painel.js               Painel de Controlo
        ├── funcionarios.js
        ├── chefes.js
        ├── contentores.js
        ├── reportes.js
        ├── reclamacoes.js
        └── perfil.js
```

As páginas nunca falam directamente com o Firebase: passam sempre pelo
`js/dados/repositorio.js`. Para acrescentar uma página nova, crie o ficheiro em
`js/paginas/` e registe-o na lista `PAGINAS` do `js/painel.js` — a barra lateral
e a navegação tratam do resto.

## 6. Colecções do Firestore

| Colecção | Campos usados |
|----------|---------------|
| `usuarios` | nome, username, senha, perfil, telefone, ativo |
| `chefes` | usuarioId, nome, telefone, quarteira, bairro, dataRegistro |
| `contentores` | chefeId, nomeChefe, quarteira, codigo, localizacao, estado |
| `reportes` | contentorId, chefeId, nomeChefe, quarteira, codigoContentor, localizacao, tipoReporte, descricao, fotoUrl, estado, dataReporte, resposta |
| `reclamacoes` | chefeId, nomeChefe, quarteira, assunto, descricao, estado, dataEnvio, resposta, dataResposta |

Estados: contentores `NORMAL` / `CHEIO` / `DANIFICADO`;
reportes `PENDENTE` / `RESPONDIDO` / `RESOLVIDO`;
reclamações `PENDENTE` / `RESPONDIDA`.

As datas são gravadas como texto no formato `dd/MM/yyyy HH:mm` — o painel
converte-as antes de ordenar, para que 03/01/2027 apareça depois de 19/12/2026.

## 7. Se os dados não aparecerem

As credenciais em `js/config/firebase-config.js` são as mesmas do
`google-services.json` da aplicação Android. Se o painel abrir mas as listas
ficarem vazias ou der erro de ligação, veja a consola do navegador (tecla F12,
separador *Console*):

- **`permission-denied`** — as regras do Firestore não permitem a leitura.
  No Firebase Console → *Firestore Database → Regras*, confirme que as regras
  em uso são as mesmas que a APK utiliza.
- **`api-key-not-valid` ou pedidos recusados** — a chave do
  `google-services.json` é uma chave de aplicação Android e pode estar
  restringida a Android no Google Cloud. Nesse caso registe uma aplicação Web:
  Firebase Console → *Definições do projecto (⚙️) → As minhas aplicações →
  Adicionar aplicação → Web (`</>`)* e substitua `apiKey` e `appId` em
  `js/config/firebase-config.js` pelos valores que aparecerem.
- **Nada acontece ao abrir a página** — abriu o ficheiro por `file://`.
  Use o Live Server (ponto 1).

## 8. Colocar online (opcional)

Por ser um site estático, serve qualquer alojamento:

```bash
npm install -g firebase-tools
firebase login
firebase init hosting      # pasta pública: txukumenta-web
firebase deploy
```

Também funciona no GitHub Pages, Netlify ou Vercel.

## 9. Nota sobre segurança

O acesso é verificado no navegador contra a colecção `usuarios`, com a senha
guardada em texto simples — tal como na aplicação Android, para as duas
continuarem compatíveis. Serve para o trabalho académico e para demonstração,
mas num sistema em uso real convém:

- usar o **Firebase Authentication** em vez de comparar senhas no cliente;
- guardar o perfil (`ADMIN`, `CHEFE`, `FUNCIONARIO`) nas *custom claims*;
- fechar as regras do Firestore para que só o administrador possa escrever.

Enquanto as regras estiverem em modo de teste, qualquer pessoa com o endereço do
projecto consegue ler e escrever na base de dados — por isso não publique o
painel online com essas regras.
