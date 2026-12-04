# AethelHost

Painel para criar e gerenciar servidores de Minecraft Java, no estilo Aternos, com tema escuro.

## Como rodar

```bash
python backend/server.py
```

Abra http://127.0.0.1:8080 no navegador. Ctrl+C no terminal desliga o backend e os servidores de Minecraft.

**Antes de reiniciar o backend, desligue seus servidores pelo painel.** Se o backend for encerrado com um servidor ligado, o painel perde o controle dele.

## Contas e login

Para usar o painel é preciso entrar com uma conta: **Google, Microsoft, GitHub, Discord**, qualquer serviço OpenID Connect ("Outro") ou **e-mail e senha** (com confirmação por um código de 6 números enviado por e-mail). Cada conta só vê e mexe nos próprios servidores (e tem a própria chave SSH para a VPS).

**Configurar (uma vez).** Cada serviço pede que você registre um "aplicativo" no site dele e cole aqui o ID e a chave secreta. Na página `login.html`, enquanto não existe nenhuma conta, aparece a seção **Configurar os logins** com o passo a passo de cada serviço e o endereço de retorno para copiar:

| Serviço | Onde criar | Endereço de retorno |
|---|---|---|
| Google | console.cloud.google.com → APIs e serviços → Credenciais → ID do cliente OAuth (Aplicativo da Web) | `http://127.0.0.1:8080/auth/callback/google` |
| Microsoft | portal.azure.com → Microsoft Entra ID → Registros de aplicativo (contas de qualquer diretório e pessoais) | `http://127.0.0.1:8080/auth/callback/microsoft` |
| GitHub | Settings → Developer settings → OAuth Apps | `http://127.0.0.1:8080/auth/callback/github` |
| Discord | discord.com/developers/applications → OAuth2 | `http://127.0.0.1:8080/auth/callback/discord` |

Use sempre `127.0.0.1` (não `localhost`): o AethelHost redireciona para ele, e o cookie de login é ligado a esse endereço. Se um dia o site for para a internet, use o endereço público (https) no registro e em `BASE_URL` (`backend/server.py`).

### Modo convidado

Na página de login, **Entrar como convidado** pede só um nome de usuário (mesmas regras do cadastro, e não pode ser um nome que já existe). O convidado **faz tudo** que uma conta normal faz (criar e ligar servidores, Explorar, Suporte, compartilhar, backups…), **menos mudar o nome e personalizar o perfil**: o backend recusa mudar nome, biografia, foto e banner, e também conectar logins ou mexer em senha, e-mail, celular e Telegram. O tema claro/escuro continua livre.

- O convidado é uma conta salva em `data/users.json` (com `"guest": true`), então continua existindo quando o backend reinicia. Ele nunca vira administrador, mesmo sendo a primeira conta.
- A conta **não tem senha**: quem clica em **Sair** (o site pede confirmação) ou perde o cookie não volta mais para ela nem para os servidores dela. A sessão dura 14 dias, como as outras.
- No máximo 30 convidados novos por hora. Se o captcha estiver configurado, ele também é pedido aqui.
- Aparece um aviso no topo de todas as páginas e a etiqueta **Convidado** no menu, com o atalho **Criar conta ou entrar**. A página Editar perfil leva para Ver perfil.

### E-mail e senha

Na página de login aparecem os serviços configurados e, depois de um **ou**, o formulário de e-mail e senha, com **Criar conta** embaixo.

- **Criar conta:** nome exibido, nome de usuário (único; 3 a 20 caracteres, **só letras minúsculas**, números, ponto, hífen ou `_`; nomes antigos com maiúscula viram minúscula ao iniciar), e-mail e senha (8 a 128 caracteres). Um código de 6 números vai para o e-mail e a conta só passa a existir depois de digitá-lo.
- **Entrar:** e-mail e senha certos, e então o código de 6 números por e-mail (a cada login).
- **O código** vale 10 minutos, 5 tentativas e uma vez só; "Reenviar" espera 1 minuto (no máximo 4 envios por pedido, 5 e-mails por endereço por hora, 60 por hora no total). 5 senhas erradas seguidas travam aquele e-mail por 15 minutos.
- **Senha:** guardada só como hash scrypt com sal (em `data/users.json`), nunca em texto. A resposta de "senha errada" e "e-mail inexistente" é a mesma, e criar conta com um e-mail que já existe não revela isso na tela (a pessoa recebe um aviso por e-mail).
- **Configurar o envio de e-mail (uma vez, o administrador):** em `login.html` (ou pelo botão "Configurar logins e e-mail" na página Administração) abra o bloco **E-mail** e preencha o SMTP. O jeito mais simples é um Gmail só para o site: ative a verificação em duas etapas, crie uma "senha de app" em myaccount.google.com/apppasswords, clique em **Preencher para o Gmail**, ponha o Gmail em Usuário/Remetente e a senha de app em Senha, salve e use **Enviar teste**. Fica em `data/mail.json` (nunca volta para o navegador). Sem isso, o formulário de e-mail e senha não aparece.
- **O e-mail do código:** HTML escuro, com título grande em negrito ("Put this code to confirm your email for AethelHost!"), uma caixa para cada número do código, "vale por 10 minutos", "se não foi você, ignore" e o link **Block this address** (em português, quando o site está em português). Vai junto uma versão em texto simples. O texto muda conforme o motivo (cadastro, entrar, trocar senha, trocar e-mail).
- **Bloquear este endereço:** o link do e-mail abre uma página de confirmação (só abrir NÃO bloqueia, para programas que abrem links sozinhos não bloquearem ninguém); o botão bloqueia. Endereços bloqueados ficam em `data/blocked_emails.json` e o AethelHost não envia mais nada para eles (nem os códigos de entrada; a página tem um botão para permitir de novo). O link é assinado com uma chave em `data/mail_secret.key`. O endereço do link é o do site (`BASE_URL`): enquanto o site só roda no seu PC, o link só abre nele.
- **Gmail:** o campo Senha aceita só a *senha de app* (16 letras; os espaços saem sozinhos). A senha normal da conta é recusada ao salvar.

- **Perfil (Google, GitHub…):** na primeira entrada por um serviço (e para contas antigas que ainda não têm), o site pede o **nome exibido**, o **nome de usuário** (único) e, com o envio de e-mail configurado, uma **senha do AethelHost** (com confirmação; ela não é a senha do Google, que o AethelHost nunca vê) antes de liberar as páginas. Com senha, nada é salvo até o código de 6 números chegar por e-mail (como criar conta por e-mail); se o e-mail já pertence a outra conta com senha, o site manda entrar nela e conectar o login pela aba Conectar-se. Sem envio de e-mail configurado (ou sem e-mail na conta), a senha não é pedida. Contas que já têm usuário não são obrigadas a criar senha. O nome escolhido não é mais sobrescrito pelo nome do serviço. `POST /api/auth/profile`.
- **A primeira conta que entrar é a administradora.** Ela herda servidores criados antes das contas existirem (e a chave SSH antiga) e é a única que pode mudar os logins depois.
- Contas são separadas por serviço: a mesma pessoa entrando pelo Google e pela Microsoft tem duas contas.
- Segurança: OAuth2 com PKCE e `state` amarrado ao navegador; a sessão dura 14 dias e só o hash dela fica em disco (`data/sessions.json`); o cookie é `HttpOnly` e `SameSite=Lax`. As chaves secretas ficam em `data/auth.json` e nunca voltam para o navegador.
- Ainda **não há limites por conta** (quantidade de servidores, RAM). Tudo roda no seu PC.
- Testes/scripts: `AETHELHOST_DATA` (pasta de dados) e `AETHELHOST_PORT` (porta) permitem subir uma instância isolada sem tocar nos servidores reais (os nomes antigos `BLOCKHOST_*` ainda funcionam). Scripts que chamam a API (`tools/gen_gamerules.py`) precisam do cookie em `AETHELHOST_COOKIE`.

### Esqueci a senha (por e-mail ou por SMS) e celular de recuperação

Na tela de entrar, **Esqueci a senha** pede o e-mail da conta e como receber o código: **por e-mail** ou **por SMS** (a opção de SMS só aparece se o administrador configurou o envio). Com o código de 6 números a pessoa escolhe a nova senha; os outros aparelhos são desconectados e chega um aviso por e-mail.

- **Celular de recuperação:** em **Editar perfil → Segurança → Celular de recuperação** a pessoa cadastra o número (com DDD; sem `+`, 10 ou 11 números viram Brasil `+55`; para outro país comece com `+`). É preciso a **senha atual**, e o número só vale depois de confirmado por um **SMS com código**. Trocar ou remover também exige a senha atual, e o e-mail da conta recebe um aviso. A tela mostra só o final do número (`+55*******5678`).
- **Só conta com senha do AethelHost:** quem entra apenas por Google/GitHub/Discord não tem senha para redefinir (e é a senha que protege o celular). Essas contas usam o botão do serviço.
- **Sem revelar quem tem conta:** a resposta é a mesma exista ou não a conta (ou tenha ou não celular), e um código errado dá as mesmas mensagens e tentativas nos dois casos. O código vale 10 minutos, 5 tentativas e uma vez; reenviar espera 1 minuto. Limites: 5 e-mails por endereço por hora e, como SMS custa dinheiro, **3 SMS por hora por conta e 30 no total**. O captcha (se configurado) também vale nesse pedido, para ninguém usar o site para mandar e-mails ou SMS em massa.
- **Configurar o SMS (o administrador, uma vez):** em `login.html` → **Configurar logins e e-mail** → bloco **SMS**. O AethelHost envia pela **Twilio** (crie a conta em twilio.com; há um teste grátis): cole o **Account SID** (começa com `AC`), o **Auth Token** e o número de envio (ou o SID de um *Messaging Service*, `MG…`), salve e use **Enviar SMS de teste**. Numa conta de teste da Twilio só dá para enviar para números verificados. Fica em `data/sms.json` (o token nunca volta para o navegador). O **modo de teste** não envia nada: mostra o código no terminal do AethelHost e o grava em `data/sms_outbox.jsonl` (serve para experimentar no seu PC).
- API: `POST /api/auth/password/forgot` (`{email, channel: "email"|"sms"}`), `POST /api/auth/password/reset` (`{challenge, code, password, confirm}`), `POST /api/account/phone/start` e `/api/account/phone/remove`, `GET`/`POST /api/auth/sms` (administrador). Testes: `AETHELHOST_SMS_TEST_BASE=http://127.0.0.1:<porta>` troca a Twilio por uma de mentira.

### Código pelo Telegram (grátis e sem limite)

Além do e-mail e do SMS, o "Esqueci a senha" pode mandar o código por um **bot do Telegram**: não custa nada, não tem limite de envios e chega na hora (como uma mensagem do bot dentro do aplicativo, e não como SMS).

- **Configurar (o administrador, uma vez):** em `login.html` → **Configurar logins e e-mail** → bloco **Telegram**. No Telegram, fale com o **@BotFather**, mande `/newbot`, escolha um nome e um @usuário terminado em `bot` e copie o **token** (`123456789:AAE…`). Cole no bloco e salve: o AethelHost confere o token com o Telegram e passa a escutar o bot (long polling, sem precisar de endereço público). Fica em `data/telegram.json` (o token nunca volta para o navegador).
- **Vincular (cada pessoa):** em **Editar perfil → Segurança → Telegram de recuperação**: digite a senha atual e toque em **Vincular Telegram**. O site abre o bot (`t.me/<bot>?start=<código>`); ao tocar em **Iniciar**, a conta fica vinculada (a tela atualiza sozinha) e o bot confirma na conversa. O código de vínculo vale 10 minutos e uma vez. Desvincular também pede a senha, e o e-mail da conta recebe um aviso nos dois casos.
- **Usar:** em **Esqueci a senha**, escolher **Pelo Telegram** (a opção só aparece com o bot configurado). Mesmas regras do e-mail e do SMS: resposta igual exista ou não a conta (ou o Telegram), código de 10 minutos, 5 tentativas e uso único, todos os aparelhos desconectados ao redefinir, captcha no pedido. Limite: 5 pedidos por hora por conta e 200 no total.
- Só conta com **senha do AethelHost** pode vincular (é a senha que protege o Telegram de recuperação). O bot só reage a `/start <código>` em conversa privada.
- API: `POST /api/account/telegram/start`, `GET /api/account/telegram/status`, `POST /api/account/telegram/remove`, `GET`/`POST /api/auth/telegram` (administrador); `channel: "telegram"` em `POST /api/auth/password/forgot`. Testes: `AETHELHOST_TELEGRAM_TEST_BASE=http://127.0.0.1:<porta>` troca o Telegram por um de mentira.

### Captcha (criar conta e criar servidor)

Para dificultar contas e servidores criados por robôs, dá para ligar o **Cloudflare Turnstile** nos dois formulários: criar conta por e-mail e senha, completar o perfil na primeira entrada por Google/GitHub/Discord/etc., e criar servidor.

- **Configurar (o administrador, uma vez):** em `login.html` → **Configurar logins e e-mail** → bloco **Captcha (Cloudflare Turnstile)**. Crie um site grátis em dash.cloudflare.com/?to=/:account/turnstile (não precisa ter o domínio na Cloudflare), adicione `127.0.0.1` e `localhost` aos domínios (e o domínio de verdade quando tiver um), widget **Managed**, e cole a **Site Key** e a **Secret Key**. Fica em `data/captcha.json` (a chave secreta nunca volta para o navegador).
- **Sem configurar, nada muda:** os formulários funcionam normalmente, sem captcha nenhum.
- O captcha só é conferido no servidor (`POST` para a Cloudflare, `backend/captcha.py`); o token do widget é de uso único.
- API: `GET /api/captcha/config` (chave pública, para montar o widget), `GET`/`POST /api/auth/captcha` (configurar, só o administrador).

## Painel do administrador

O administrador (a primeira conta) ganha o link **Administração** no topo (`admin.html`): totais (contas, servidores, ligados agora, jogadores online, RAM em uso neste PC), uma lista de todas as contas (nome, e-mail, serviço de login, data de entrada, último login, sessões abertas) e, dentro de cada uma, os servidores dela com plano, software, versão, RAM, porta, se tem endereço público, se está ligado e quantos jogadores. Tem busca por conta, e-mail ou servidor e atualiza sozinho a cada 5 segundos. Servidores cujo dono não existe mais aparecem numa lista à parte. É só leitura por enquanto (`GET /api/admin/overview`, só para o administrador; para os outros a API responde 403).

## Perfil, tema e mesclar contas

- **Menu do perfil:** clicar no seu nome/foto no topo abre um menu com **Ver perfil**, **Administração** (só a administradora) e **Sair**.
- **Ver perfil** (`profile.html`): banner com o ícone do AethelHost repetido (a edição do banner vem depois), foto, nome, `@usuário`, e-mail, formas de entrar e data de entrada, e a seção **Aparência** para escolher o fundo do site: **Escuro** (padrão) ou **Branco**. A escolha fica guardada no navegador (`bh_theme`).
- **Várias formas de entrar numa conta:** uma conta pode ter Google + e-mail e senha etc. (`links` em `data/users.json`). Login por qualquer uma delas cai na mesma conta.
- **Mesclar contas** (administradora): em Administração, o botão **Mesclar em outra conta…** junta uma conta duplicada na conta escolhida: os logins, os servidores e a chave SSH passam para ela; quem estava logado na conta antiga continua logado na única. Se as duas têm senha de e-mail, não mescla. `POST /api/admin/merge`.

## Compartilhar servidores e notificações

Na aba **Acesso e Compartilhamento** de um servidor, o dono escreve o **nome de usuário** de outra conta, escolhe o **nível de acesso** e o **acesso aos arquivos** e envia o convite. A pessoa vê o convite no **sino** (ao lado do perfil, no topo) e só ganha acesso se **aceitar**. O servidor aparece na lista dela com o selo **Compartilhado** (e "Compartilhado por …").

| Nível | Pode |
|---|---|
| **Dono** | tudo: também exclui o servidor, mexe na VPS e decide quem tem acesso |
| **Completo** | ligar/desligar, console e comandos, jogadores (op, ban, whitelist), opções, software, mods/plugins, mundos, backups, ícone/nome, endereço público. Não muda o compartilhamento nem exclui |
| **Básico** | ver status, console e jogadores; ligar e desligar. Nada de configurações |

**Arquivos** tem nível próprio: *Nenhum* (a aba some), *Somente leitura* (vê e baixa) ou *Leitura e escrita* (edita, envia, renomeia, apaga).

- O dono muda o nível ou remove a pessoa a qualquer momento (ela é avisada no sino). Quem recebeu pode **sair** do servidor.
- Todos com acesso veem a lista de quem tem acesso; só o dono altera. Um convite pendente ainda não dá acesso a nada.
- O sino também avisa quando alguém aceita, recusa ou sai, e quando o seu acesso muda. Convites só saem do sino quando aceitos ou recusados.
- Segurança: as permissões são conferidas no servidor (a interface só esconde o que a pessoa não pode usar), antes de ler qualquer upload; quem não tem acesso recebe 404, como se o servidor não existisse. Limite de 20 pessoas por servidor e 15 convites por hora por conta. Quem recebe o servidor não vê os dados da VPS do dono, e o servidor da VPS continua usando a chave SSH do dono.
- Dados: `shares` em `data/servers.json` e `data/notifications.json`. API: `/api/servers/<id>/shares`, `/api/notifications`.

## Editar perfil (`settings.html`)

No menu do seu nome (topo): **Editar perfil**. A página tem duas abas na lateral, como o painel do servidor: **Personalizar** (foto, banner, nome e aparência) e **Segurança** (trocar a senha e o e-mail). Recarregar ou mandar o link com `#security` abre direto na aba certa. Nelas:

- **Foto:** troque por uma imagem sua (PNG, JPEG, WebP ou GIF; o navegador recorta em quadrado 256×256 antes de enviar) ou volte para a do serviço de login (Google…). **Banner:** escolha uma das 6 cores prontas (com os ícones do AethelHost) ou envie uma imagem (recortada em 1200×300). **Nome exibido:** editável. O nome de usuário não muda.
- **Tema** Escuro/Branco fica guardado na conta e vale em qualquer aparelho.
- **Conectar-se (3ª aba):** mostra Google, Microsoft, GitHub, Discord e E-mail e senha, cada um como *Conectado* ou *Não conectado*. **Conectar** leva ao serviço e volta ligando aquele login à conta em que você já está (sem criar outra conta): depois, entrar por ele cai sempre nela. Um login que já é de outra conta não liga (fala para pedir à administradora que mescle). **Desconectar** tira um login, desde que sobre outra forma de entrar. `GET /auth/link/<serviço>`, `POST /api/account/unlink`.
- **Tela de espera:** ao pedir o código por e-mail (trocar senha/e-mail e também entrar/criar conta), a tela fica cinza meio transparente com "Aguarde..." até o e-mail ser enviado, para ninguém achar que a mudança já foi feita.
- **Trocar a senha:** senha atual + nova + confirmação → um código de 6 números vai para o e-mail da conta → ao digitá-lo a senha muda, os *outros* aparelhos são desconectados e um aviso vai por e-mail. Quem entra só pelo Google/GitHub/Discord vê **Criar uma senha** (sem senha atual) e passa a poder entrar também com e-mail e senha.
- **Trocar o e-mail:** senha atual + novo e-mail (duas vezes) → o código vai para o e-mail **novo** (prova que é seu) → ao digitá-lo o e-mail muda e o e-mail antigo recebe um aviso. Exige ter senha. Se o e-mail novo já é de outra conta, a resposta é a mesma (ninguém descobre quem tem conta) e a dona recebe um aviso.
- Segurança: 5 senhas atuais erradas seguidas travam por 15 minutos; fotos/banners são conferidos pelo conteúdo (só PNG/JPEG de verdade, com limite de tamanho e de dimensões); tudo só afeta a conta logada. Arquivos em `data/avatars/` e `data/banners/`. API: `/api/account/*`, `/api/users/<id>/avatar|banner`.

## Biografia do perfil

Um texto curto (até 160 caracteres) sobre a pessoa, editável em **Editar perfil → Personalizar** (embaixo do nome exibido, com contador de caracteres) e mostrado em **Ver perfil**, logo abaixo do @usuário. É opcional: sem biografia, o espaço nem aparece. Aceita **negrito** (`**texto**`), emojis (o botão 🙂 abre um seletor com 36 emojis prontos, sem precisar de teclado especial) e quebra de linha (Enter na caixa de texto); em "Ver perfil" tudo isso aparece formatado, nunca como HTML. O texto é limpo de HTML e caracteres de controle (mesma regra do resto do site: sem `<`/`>`, linhas em branco demais somem), mas quebras de linha comuns são mantidas. API: `POST /api/account/bio` (campo `bio` em `GET /api/auth/me` e em toda conta pública). Testes: `test_bio.py` (12 verificações).

## Como funciona

- `index.html`, `login.html`, `servers.html`, `create.html`, `panel.html`, `css/`, `js/`: o site.
- `backend/auth.py`: contas, login OAuth e sessões. `backend/accounts.py`: e-mail, senha e códigos. `backend/mail.py`: envio de e-mail (SMTP).
- `backend/tunnel.py`: endereço público dos servidores deste PC pelo playit.gg.
- `backend/server.py`: serve o site e a API, liga os servidores neste PC e controla a VPS por SSH.
- `backend/software.py`: versões do Minecraft e download dos programas de servidor (Vanilla, Paper, Purpur, Fabric).
- `backend/content.py`: mods e plugins (busca e instalação pelo Modrinth, envio de `.jar`).
- `backend/manage.py`: jogadores, arquivos, mundos e backups.
- `backend/props.py`: leitura e escrita do `server.properties`.
- `backend/net.py`: downloads só de sites oficiais conhecidos, com conferência de hash.
- `data/`: servidores, mundos, backups, chaves SSH e jars baixados. Fica só no seu PC (não vai para o git).

## Software e versões

As versões vêm ao vivo dos sites oficiais (Mojang, PaperMC, Purpur, Fabric), então versões novas aparecem sozinhas.

| Software | Aceita | Fonte |
|---|---|---|
| Vanilla | nada | Mojang |
| Paper | plugins | PaperMC |
| Purpur | plugins | PurpurMC |
| Fabric | mods | FabricMC |
| Quilt | mods (Quilt e Fabric) | QuiltMC |
| Forge | mods | Forge (instalador oficial) |
| NeoForge | mods | NeoForged (instalador oficial) |

Quilt, Forge e NeoForge rodam um instalador oficial uma vez, dentro da pasta do servidor (só no plano Grátis por enquanto).

Cada versão exige um Java mínimo (a Mojang informa qual). O backend procura os Javas instalados e desativa as versões que o PC não consegue rodar, mostrando o comando `winget` para instalar o que falta.
Ex.: as versões 26.x exigem Java 25 (`winget install EclipseAdoptium.Temurin.25.JDK`).

Ao trocar de software ou de versão, o backend guarda um backup do mundo em `data/backups/`. Voltar para uma versão mais antiga pede confirmação.

## Mods e plugins

Na aba **Mods** (Fabric) ou **Plugins** (Paper/Purpur) você busca no Modrinth só o que é compatível com o seu servidor, instala (as dependências obrigatórias vêm junto), envia um `.jar` seu, ativa/desativa ou remove. Tudo isso só com o servidor desligado.

### Busca: todos os mods do software, com filtro

A busca do **Modrinth** na aba Mods/Plugins mostra **todos** os mods (ou plugins) do **software do servidor**, de qualquer versão do Minecraft, e não só os da versão atual. O interruptor **Só compatíveis com <versão>** filtra os que têm versão para o Minecraft do servidor. Cada resultado fora da versão vem marcado **Outra versão do Minecraft** e o botão vira **Ver versões** (abre a página do mod direto na aba Versões, onde dá para instalar mesmo assim); os compatíveis continuam com **Instalar**. Mods de outros softwares nunca aparecem. API: `GET /api/servers/<id>/content/search?q=&offset=&compat=1` (cada resultado traz `compatible`).

### Página do mod e dependências

Na aba **Mods/Plugins**, tocar num resultado da busca abre a **página do mod** (← Voltar volta aos resultados; o botão **Instalar** da linha continua instalando direto):

- **Cabeçalho:** ícone, descrição, downloads, categorias, **Instalar** (as obrigatórias que faltam entram junto) e link para o Modrinth.
- **Neste servidor:** a versão exata que será instalada (número, estável/beta/alpha) para o software e a versão do Minecraft do servidor; se não existe, avisa.
- **Dependências:** cada uma é uma linha com o botão **Instalar** próprio (ou *Instalado*), para instalar também as opcionais/recomendadas, como no Aternos; tocar na linha abre a página dela (e ← Voltar volta para a anterior). Mostra o nome, a descrição e o tipo: **Obrigatória** (instalada junto, ou já instalada), **Opcional/recomendada** (não instala sozinha), **Incompatível** (com alerta forte se já está instalada) e **Já vem dentro do mod**. As obrigatórias que faltam são instaladas juntas.
- **Para jogar:** o que os jogadores precisam. Plugin: nada, só o servidor. Mod: diz se cada jogador **precisa instalar o mod no Minecraft dele** (mesmo modificador e versão), se é opcional ou se fica só no servidor, e lista as dependências obrigatórias que **também** precisam estar no cliente.
- **Abas, como no Modrinth:** a página tem **Descrição** (o texto do projeto, com títulos, listas, código, links, **imagens clicáveis (as insígnias `[![...](imagem)](link)`)** e imagens de sites conhecidos: CDN do Modrinth, shields.io, GitHub, imgur, Discord…; imagem de outro site vira só o link; tudo montado sem `innerHTML`), **Galeria**, **Changelog** e **Versões**. A coluna do lado mostra *Neste servidor*, *Dependências* e *Para jogar* (no painel estreito ela vem antes das abas).
- **Como no Modrinth (barra lateral e cabeçalho):** o cabeçalho traz downloads, **seguidores** e **quando foi atualizado pela última vez** ("Atualizado há 6 dias", no idioma da página). A coluna do lado ganhou **Compatibilidade** (versões do Minecraft do projeto, com a do seu servidor em destaque e o aviso se ela está ou não na lista; e as plataformas), **Links** (código-fonte, problemas, wiki, Discord; só https), **Criadores** (pessoas ou a organização) e **Detalhes** (licença, **publicado** e **atualizado** com data completa, seguidores).
- **Todas as versões, mesmo as incompatíveis:** a aba **Versões** lista todas as versões do projeto para o **software do servidor** (em qualquer versão do Minecraft), com tipo (estável/beta/alpha), versões do Minecraft, data, downloads e a marca *Compatível com o seu servidor* ou *Outra versão do Minecraft*; há o filtro "Só compatíveis". O botão **Instalar** normal (topo da página e das linhas de busca) continua escolhendo sozinho a versão compatível. Na aba Versões cada linha tem o seu botão: **Instalar** (compatível) ou **Instalar mesmo assim** (pede confirmação e instala com o aviso "pode não funcionar"). Escolher uma versão troca a que já estava instalada.
- **Sem misturar softwares:** versões de outros softwares (Forge num servidor Fabric, Paper num Fabric…) não aparecem e o servidor recusa instalá-las (400). As dependências obrigatórias da versão escolhida entram pela versão compatível de cada uma.
- API: `GET /api/servers/<id>/content/project?id=<projeto ou slug>` (descrição, galeria, dependências), `GET .../content/versions?id=` (todas as versões) e `POST .../content/install` com `version` opcional (nível Completo). Testes: `test_moddeps.py` (43 verificações, com o Modrinth de verdade).

## Aparência: capa e subtítulo

- **Ícone (capa)**: em Opções (ou ao criar o servidor) você escolhe qualquer imagem. O navegador a reduz para 64×64 (corte no centro, mantendo a transparência) e ela vira o `server-icon.png` do Minecraft, além de aparecer na lista, no cabeçalho do painel e na aba do navegador. Sem imagem, vale o ícone padrão do AethelHost (`assets/default-icon.png`, gerado por `python tools/make_icon.py`).
- **Subtítulo com cores**: editor com as 16 cores, negrito, itálico, sublinhado, riscado, ofuscado, limpar e alinhamento (o alinhamento é aproximado). Usa os códigos `&a`, `&l`, `&r`… (só minúsculas) e aceita até 2 linhas. O preview imita a lista de servidores do Minecraft.

## Painel

- **Opções**: as configurações do `server.properties` (vagas, modo de jogo, dificuldade, whitelist, PvP, distâncias, pacote de recursos…) e **todas as gamerules**, cada uma numa linha com o controle e a chave `chave=valor` embaixo, com busca e uma barra para salvar ou descartar. Além de nome, subtítulo e ícone. As propriedades só mudam com o servidor desligado; as gamerules podem mudar com ele ligado e são reaplicadas a cada início. As listas vêm de servidores reais (`tools/gen_gamerules.py` gera `backend/gamerules.json`), com os nomes antigos (até a 1.21.x, `keepInventory`) e os novos (a partir da 26.1, `keep_inventory`).
- **Jogadores**: quem está online (expulsar, tornar operador, banir), lista de permitidos (whitelist), operadores e banidos. Com o servidor ligado usa comandos; desligado, grava nos arquivos do Minecraft e consulta a Mojang para achar o UUID.
- **Arquivos**: navegar pela pasta do servidor, editar arquivos de texto, enviar, baixar (pastas viram .zip), renomear e apagar.
- **Mundos**: escolher o mundo em uso, criar (nome, tipo e semente), baixar, enviar um .zip seu e apagar.
- **Backups**: criar (com o servidor ligado ele salva antes de copiar), restaurar, baixar e apagar. O AethelHost também guarda um backup antes de trocar de software, restaurar ou apagar um mundo.
- Mudanças em arquivos, mundos, mods e propriedades só com o servidor desligado.
- As abas ficam nesta ordem: Servidor, Opções, Console, Jogadores, Software, Mods/Plugins (não aparece no Vanilla), Mundos, Arquivos e Backups.

## Backups automáticos

Na aba **Backups**, o campo **Backups automáticos** deixa escolher **Desligado**, **Todo dia**, **Toda semana** ou **Todo mês** (30 dias). O primeiro backup sai daqui a um período inteiro, e a tela mostra a data do próximo. Eles ficam na lista com a etiqueta **Automático** e o AethelHost guarda os **10 mais recentes** (os manuais e os de segurança antes de mudar algo não entram nessa limpeza).

- **Servidor ligado:** o backup salva tudo antes de copiar (`save-off`, `save-all flush`, `save-on`), como no botão manual. Se ele estiver ligando ou desligando, espera.
- **PC desligado na hora:** o backup vencido sai assim que o AethelHost voltar. Se falhar (por exemplo, a VPS fora do ar), tenta de novo em 1 hora.
- **Google Drive:** se o dono do servidor vinculou o Drive e ligou o envio automático, os backups agendados também sobem para o Drive dele.
- Funciona no plano Grátis e na VPS. Quem tem acesso completo ao servidor pode mudar o agendamento. API: `POST /api/servers/<id>/backups/schedule` com `{"every": "off|daily|weekly|monthly"}`; o estado vem em `GET /api/servers/<id>/backups` (`schedule`).

## Google Drive nos backups

Na aba **Backups** cada conta pode **vincular o próprio Google Drive** e guardar cópias dos backups lá: botão **Enviar ao Drive** em cada backup (com o andamento em %, e o selo **No Drive** com link quando termina) e a opção **Enviar os backups manuais para o Drive automaticamente**. Os arquivos vão para a pasta **AethelHost Backups** do Drive da pessoa (nome `<servidor>-<backup>`). Funciona no plano Grátis e na VPS (na VPS o backup é baixado da VPS para este PC e enviado).

- **O que o AethelHost enxerga:** só o acesso `drive.file` (arquivos que ele mesmo criou). O resto do Drive fica fora do alcance dele. Cada conta usa o **próprio** Drive: quem recebeu um servidor compartilhado precisa vincular o dele.
- **Configurar (o administrador, uma vez):** usa o mesmo aplicativo do login com Google (ID e chave secreta já cadastrados em Configurar logins). No Google Cloud, do mesmo projeto: (1) ative a **Google Drive API**; (2) na tela de permissão OAuth, adicione o escopo `.../auth/drive.file`; (3) em "URIs de redirecionamento autorizados" adicione `http://127.0.0.1:8080/auth/drive/callback` (o botão mostra esse endereço para o administrador). Se o aplicativo estiver em modo de **teste**, o Google expira a permissão em 7 dias: publique o aplicativo ("Em produção") para valer sem prazo.
- **Segurança:** o vínculo usa OAuth2 com PKCE e `state` amarrado ao navegador; o token de longo prazo fica em `data/drive.json` (só o dono do arquivo lê) e nunca volta para o navegador. Se o Google cancelar a permissão, o vínculo some e o site pede para vincular de novo. Desvincular avisa o Google para invalidar o token; o que já está no Drive continua lá.
- API: `GET /api/drive`, `POST /api/drive/unlink`, `POST /api/drive/settings`, `GET`/`POST /api/servers/<id>/backups/drive`; navegador: `/auth/drive/start`, `/auth/drive/callback`. Testes: `AETHELHOST_DRIVE_TEST_BASE=http://127.0.0.1:<porta>` troca o Google por um de mentira.

## Idioma

O idioma padrão é o **inglês** (quem abre o site pela primeira vez o vê em inglês, sem piscar em português antes). O botão **PT | EN** no topo troca a interface entre inglês e português e lembra a escolha no navegador (quem já tem uma escolha guardada, mesmo que automática, continua com ela). O dicionário está em `js/i18n-en.js`; para achar textos novos que ainda faltam, rode `python tools/extract_strings.py`.

## Listas de escolha

Os menus de versão, software, memória e tipo de mundo usam o componente próprio de `js/ui.js` (com busca e grupos por série de versão), não o menu padrão do navegador.

## Planos

- **Grátis**: roda neste PC. Fecha sozinho quando fica sem jogadores (ou ninguém entra depois de ligar): de 5 horas com poucos servidores ligados a 10 minutos com muitos (veja "Tempo sem jogadores" abaixo).
- **VPS** (beta): conecta por SSH com uma chave gerada pelo app (uma por conta; a privada nunca sai do PC). Ao ligar pela primeira vez, instala Java, tmux e curl na VPS (precisa ser root ou ter `sudo` sem senha; Ubuntu, Debian, Oracle Linux e parecidos com `apt` ou `dnf`), baixa o servidor e liga dentro de um `tmux`. O servidor continua rodando na VPS mesmo se o AethelHost fechar: ao reiniciar, ele reconecta sozinho.
  - **O que funciona na VPS:** ligar, desligar, console e comandos; **Jogadores** (whitelist, operadores, banidos), **Opções** (`server.properties` e regras do jogo), **Arquivos**, **Mundos**, **Backups** e **Mods/Plugins** (busca e instalação pelo Modrinth: a própria VPS baixa e confere o hash). Tudo por SSH, na pasta `~/aethelhost/<id>` (backups em `~/aethelhost/backups/<id>`, como `.tar.gz`). Vanilla, Paper, Purpur, Fabric, Quilt, Forge e NeoForge (os três últimos rodam o instalador uma vez na VPS).
  - **Memória:** a aba Software deixa escolher a RAM (até 80% da memória da VPS; clique em **Testar conexão** para o AethelHost medir). Se a VPS tiver menos do que o pedido, o servidor usa o que dá e avisa no console.
  - **Segurança:** endereços internos (`localhost`, `10.x`, `192.168.x`, `172.16-31.x`, `169.254.x`…) são recusados, para o site não virar um jeito de escanear a rede onde ele roda (para testar numa rede local: `AETHELHOST_ALLOW_PRIVATE_VPS=1`). Limites por conta: 10 servidores em VPS e 3 VPS diferentes. Caminhos de arquivos são conferidos (sem `..` nem atalhos que saiam da pasta do servidor); zips de mundo são extraídos com verificação de caminho.
  - **Limitações:** o endereço para jogar é `IP-da-VPS:porta` (sem o endereço bonito do playit). O painel do provedor (Oracle, AWS…) precisa liberar a porta do servidor; isso o AethelHost não consegue fazer. Enviar um mundo `.zip` exige `python3` na VPS. Testado com uma VPS Ubuntu real acessada por SSH (no WSL); ainda não com um provedor de nuvem de verdade.

## Explorar, selo "Confiável por AethelHost" e Suporte

- **Explorar** (`explore.html`, **só para quem tem conta**: sem login as páginas mandam para o login e a API responde 401): lista pública dos servidores que o dono escolheu mostrar. Cada cartão traz nome, ícone, subtítulo colorido, descrição, endereço com **Copiar**, estado, jogadores, software/versão e a etiqueta **Whitelist** quando a lista de permitidos está ligada. Filtros por texto, software, "só confiáveis" e "só online"; a lista atualiza sozinha a cada 10 s.
- **Formato "Discover" (como o Roblox):** a página inicial do Explorar tem **fileiras** rolando na horizontal: **Mais jogados** (horas de jogador nos últimos 7 dias; o AethelHost anota a cada minuto quantos jogadores há em cada servidor listado, em `data/explore_stats.json`), **Recentes**, **Pouco populares** e **Variados** (mistura que muda a cada hora). "Ver tudo" abre a lista completa naquela ordem (`?sort=top|new|low|mix`). Filtro **Sempre ligado (VPS) / Pode fechar (Grátis)**, além de texto, software, "só confiáveis" e "só online".
- **Página de cada servidor** (`listing.html?id=…`, aberta ao tocar no cartão): descrição, como entrar, estado, jogadores, software, sempre ligado ou não, desde quando está no Explorar, horas jogadas e ranking, denunciar e, para o administrador, dar/tirar o selo e tirar do Explorar. Servidor que não está no Explorar mostra a página "Puts!" (404).
- **Selo direto pelo Explorar:** o administrador vê **Dar selo / Tirar selo** em cada cartão e na página do servidor (com nota privada opcional).
- **Cloudflare ao publicar:** com o Turnstile configurado, ligar o Explorar num servidor exige passar pelo captcha (`captcha` em `POST /api/servers/<id>/explore`); salvar a descrição ou tirar da lista não pede.
- **Aparecer no Explorar** (só o dono): painel do servidor → aba **Servidor** → cartão **Explorar**: liga/desliga e descrição de até 200 caracteres. No plano Grátis exige o endereço público (playit.gg) ligado; na VPS o endereço é `IP:porta` (o cartão avisa que o IP fica visível). No máximo 3 servidores por conta. Só `id`, nome, subtítulo, descrição, software, versão, estado, jogadores, endereço, dono (@usuário) e ícone saem na lista: nunca o id interno do dono, convites, dados da VPS nem a nota do administrador.
- **Selo "Confiável por AethelHost"** (só o administrador): em `admin.html`, seção **Explorar** (ou no botão **Dar selo** de qualquer servidor), com uma nota privada opcional. Guarda quem deu, quando e o software/versão testados. O selo cai sozinho (e o dono é avisado no sino) se o dono trocar o software ou a versão ou mexer nos mods (instalar, enviar, ligar/desligar, apagar); a administração pode dar de novo depois de olhar. Critérios (também no Suporte): o servidor liga e dá para entrar, sem mods/plugins maliciosos nem golpe, sem conteúdo ofensivo ou ilegal.
- **Denúncias:** botão **Denunciar** em cada cartão (precisa de login; motivo + detalhes opcionais; uma por pessoa por servidor, 10 por dia). Com **5 denúncias em aberto de pessoas diferentes** o servidor sai da lista até o administrador analisar. O administrador vê as denúncias em `admin.html`, pode **Descartar** ou **Tirar do Explorar** (o dono não consegue anunciar de novo e é avisado; **Liberar** desfaz). Ficam em `data/reports.json`.
- **Suporte** (`support.html`, guias abertos a todos): guias bilíngues (PT/EN) por assunto com busca (começar, planos e VPS, amigos e acesso, mods/mundos/backups, conta e segurança, Explorar, problemas comuns; `support.html#explorar` abre um guia direto). Quem está logado também pode **falar com a equipe**: assunto + título + mensagem (5 por hora, 15 por dia, 10 conversas abertas), acompanha as respostas e conversa na mesma tela; a resposta chega no sino. O administrador responde/encerra em `admin.html`, seção **Suporte**. Ficam em `data/support.json`.
- O link **Explorar** só aparece no menu para quem está logado; o **Suporte** (guias) segue aberto a todos.
- API: `GET /api/explore?q=&software=&always=0|1&verified=1&online=1&sort=top|low|new|mix|rows=1`, `GET /api/explore/<id>`, `GET /api/explore/<id>/icon` (todas exigem login), `POST /api/explore/<id>/report`, `POST /api/servers/<id>/explore` (dono), `GET`/`POST /api/admin/explore` (administrador), `GET`/`POST /api/support`, `POST /api/support/<id>/reply|close`, `GET /api/admin/support` e `POST /api/admin/support/reply` (administrador). Testes: `test_explore.py` (109 verificações).

## Teto de servidores ligados e fila (plano Grátis)

- **Teto:** quantos servidores do plano Grátis podem ficar ligados neste PC ao mesmo tempo (ligando, ligados ou desligando). O administrador escolhe em `admin.html` → **Capacidade do plano Grátis** (padrão **10**; **0 = sem limite**). Fica em `data/capacity.json`. Servidores em VPS (do cliente) não entram na conta.
- **Fila:** com o teto cheio, **Iniciar** põe o servidor no fim da fila (o painel mostra "Na fila (posição N)", quantos estão ligados e o botão **Sair da fila**; a lista de servidores também mostra a posição). Se já tem gente esperando, quem chega depois também entra na fila (ordem de chegada). Quando abre vaga, ou quando o administrador aumenta o teto, o primeiro da fila liga sozinho (a checagem roda a cada 2 s) e a pessoa recebe um aviso no sino. Apertar Iniciar de novo não duplica; excluir o servidor tira da fila. A fila fica na memória: reiniciar o site a esvazia.
- API: `POST /api/servers/<id>/start` responde 202 com `queue: { position, waiting }` e `capacity: { running, max }` no servidor; `POST .../stop` sai da fila; `GET`/`POST /api/admin/capacity` (administrador). Testes: `AETHELHOST_FAKE_START=1` liga servidores "de mentira" (sem Java), usado em `test_capacity.py` (31 verificações).

## VPS própria como saída para fila e limites

O plano **VPS** (o cliente traz a máquina) não passa por nada do plano Grátis: **sem fila, sem teto de servidores ligados, sem vaga de conta, sem teto de RAM e de jogadores e sem fechar por inatividade**; o custo é da máquina do cliente, não da plataforma. Para a pessoa achar essa saída na hora certa:

- **Fila:** o aviso do painel ("Servidor cheio… Nº da fila") traz o link *Prefere não esperar? Crie um servidor na sua própria VPS* (`create.html?plan=vps`, que já marca o plano VPS).
- **Vagas esgotadas:** o aviso do passo do plano, em `create.html`, ganhou o botão **Criar com a minha VPS** ao lado de *Entrar na lista de espera*.
- **Comparação:** os cartões de plano (página inicial e `create.html`) e o guia *Plano Grátis* do Suporte dizem que a VPS não tem fila nem limites.
- Um servidor Grátis que já existe não vira VPS (não há migração): a pessoa cria um novo na VPS.

## Máquinas de jogo: separar o site dos servidores

Para o site (contas, painel, Explorar) ficar numa máquina só de painel e os servidores do plano Grátis rodarem em outras, o administrador cadastra **máquinas de jogo** ("nós") em `admin.html` → **Máquinas de jogo** (guardadas em `data/nodes.json`).

- **Como funciona:** uma máquina de jogo é um computador ou VPS seu (Linux, com `sudo` sem senha para o usuário) acessado por SSH. Um servidor Grátis que mora nela usa **o mesmo código dos servidores em VPS** (SSH + tmux): o AethelHost instala Java e tmux, baixa o jar, controla o console, e os jogadores, arquivos, mundos, backups (inclusive automáticos e o Google Drive) e mods funcionam igual. A diferença é que a máquina é da plataforma, então vale tudo do plano Grátis (teto de RAM, de jogadores, fila, tempo sem jogadores, vagas de contas).
- **Cadastrar:** copie a **chave pública do AethelHost** (mostrada na seção, uma só para todas as máquinas, `data/keys/platform`) para o `~/.ssh/authorized_keys` do usuário da máquina, preencha nome, IP, porta SSH, usuário e **quantos servidores ela liga ao mesmo tempo**, e clique em **Testar conexão** (mostra o sistema e a memória). Máquinas cadastradas pelo administrador podem estar numa rede interna (as VPS dos clientes não).
- **Onde vai cada servidor:** ao criar, o servidor Grátis novo vai para a máquina **menos cheia** (cada uma guarda até 5x o que liga ao mesmo tempo) e **fica lá** (não muda de máquina). Se todas estiverem cheias, roda neste PC, a não ser que você desligue **Este PC também roda servidores Grátis**; aí ninguém consegue criar até abrir vaga (erro 503). Sem máquinas cadastradas nada muda: tudo roda neste PC.
- **Teto e fila por máquina:** cada máquina tem o seu teto de servidores ligados e a sua própria fila; as filas andam separadas. O tempo sem jogadores até fechar também se mede pela lotação da máquina do servidor. O endereço de jogo é `IP-da-máquina:porta` (sem playit.gg) e o servidor pode entrar no Explorar sem endereço público.
- **Manutenção:** **Desativar** faz a máquina parar de receber servidores novos (os que já estão nela continuam). **Remover** só funciona sem servidores nela. Excluir um servidor apaga a pasta e os backups dele na máquina. Servidores que já existiam neste PC continuam aqui (não mudam de máquina).
- API: `GET`/`POST /api/admin/nodes` (`action`: `add`, `update`, `remove`, `check`, `settings`). Testes: `test_nodes.py` (41 verificações, com um SSH de mentira) e `test_node_real.py` (uma máquina de verdade: Ubuntu no WSL).

## Vagas de contas no plano Grátis e lista de espera

- **Limite de contas:** quantas contas *diferentes* podem ter servidor no plano Grátis (o administrador escolhe em `admin.html` → **Capacidade do plano Grátis** → *Contas no plano Grátis*; **0 = sem limite**, que é o padrão; fica em `data/capacity.json`). Quem já tem servidor Grátis continua tendo (mesmo que o limite baixe) e pode criar mais servidores; a VPS própria não conta.
- **Sem vaga:** ao tentar criar um servidor Grátis, a conta nova recebe erro 403 e entra na **lista de espera** (`data/waitlist.json`). Em `create.html`, no passo do plano, aparece "As vagas do plano Grátis estão esgotadas", com **Entrar na lista de espera** / **Sair da lista** e a posição; escolher VPS libera o botão.
- **Ordem justa:** quem espera tem a vez antes de quem chega depois: se sobra 1 vaga, só o primeiro da lista pode criar; quem furar a fila entra no fim da lista.
- **Aviso:** quando abre vaga (alguém apaga todos os servidores Grátis, ou o administrador aumenta o limite), o primeiro da lista recebe um aviso no sino, checado a cada ~30 s e na hora em que o limite é mudado. A pessoa tem **48 horas** para criar; depois perde a vez. Criar o servidor tira da lista. O administrador vê a lista (com "Avisada") no mesmo cartão.
- API: `GET /api/free/status`, `POST /api/free/waitlist/join|leave`, `freeAccounts` em `POST /api/admin/capacity`. Testes: `test_capacity.py` (95 verificações no total).

## Limites de RAM e jogadores (plano Grátis)

- **RAM:** no plano Grátis o **Vanilla** usa de 512 MB a **1 GB**; com **mods ou plugins** (Paper, Purpur, Fabric, Quilt, Forge, NeoForge) de **1 GB a 2 GB** (1, 1,5 e 2 GB), sempre respeitando 75% da memória do PC. Servidor novo nasce com 1 GB. A aba **Software** mostra só essas opções (e troca a lista ao escolher outro software); trocar de Vanilla para Paper libera até 2 GB e voltar ajusta a RAM para o teto do Vanilla. Servidores que já existiam acima do teto são reduzidos sozinhos, e o teto vale de novo na hora de iniciar.
- **Jogadores:** máximo de **20** por servidor (a aba **Opções** recusa mais que isso; se o `server.properties` tiver um valor maior, ele é reduzido ao iniciar).
- Os três números (RAM do Vanilla, RAM com mods/plugins, jogadores) o administrador muda em `admin.html` → **Capacidade do plano Grátis** → *Limites de cada servidor Grátis* (guardado em `data/capacity.json`). **Servidores em VPS própria não têm esses limites** (a opção de servidores grandes, tipo Hypixel, fica para o futuro).
- API: `GET /api/meta` traz `freeRam` e `freeLimits`; `POST /api/admin/capacity` aceita `limits: { vanillaRamMb, moddedRamMb, maxPlayers }` (atualização parcial). Testes: `test_capacity.py`.

## Tempo sem jogadores até fechar (plano Grátis)

- O servidor do plano Grátis fecha sozinho quando fica **sem jogadores** ou quando **ninguém entra depois de ligar** (o relógio começa quando o servidor fica online). O console avisa "Sem jogadores: o servidor fecha em 1 minuto." uma vez por período vazio e depois "Fechando o servidor: X sem jogadores."
- O tempo **depende de quantos servidores estão ligados**: até `lowServers` ligados vale `lowMinutes`; a partir de `highServers` vale `highMinutes`; no meio diminui aos poucos (linear). Padrão: até **10** ligados = **5 h**, a partir de **100** = **10 min**. O administrador muda os quatro números em `admin.html` → **Capacidade do plano Grátis** → *Tempo até fechar sem jogadores* (guardado em `data/capacity.json`; mínimo 1 minuto, máximo 24 h). O painel do servidor mostra a contagem e o limite atual ("01:20:00 · limite 5 h"), que muda se a lotação mudar.
- API: `GET`/`POST /api/admin/capacity` aceitam `max` e/ou `idle` (`{ lowServers, lowMinutes, highServers, highMinutes }`, atualização parcial); o servidor traz `capacity.idleSeconds`. Testes: `test_capacity.py` (inclui o fechamento por inatividade).

## Sem oferta de tradução do navegador

Todas as páginas têm `<meta name="google" content="notranslate">`: o Chrome não oferece mais "Traduzir esta página" (a tradução ruim do navegador atrapalhava). O idioma é escolhido pelo botão **PT | EN** do próprio site.

## Apps (packs)

Botão **Apps** no painel do servidor, embaixo de Backups (precisa de acesso Completo). Um **pack** deixa o servidor pronto para um estilo de jogo com um clique: o AethelHost instala os plugins/mods certos do Modrinth (com hash conferido, igual à aba Mods) e a aba vira o **painel daquele pack**, e o botão do menu passa a se chamar `.SMP`.

- **.SMP** (servidores de sobrevivência): escolha o estilo.
  - **Raiz (Unmodified):** Minecraft puro, sem /rtp, /tpa, /home… O painel traz atalhos para as regras (dificuldade, perder itens ao morrer, mobs quebrando blocos) e um aviso para todos os jogadores.
  - **Modificado (Modified):** estilo Donut SMP. Escolha os recursos: **Teleporte e casas** (HuskHomes: /rtp, /tpa, /home, /spawn, /warp, /back), **Cargos e permissões** (LuckPerms), **Proteção de terreno** (GriefPrevention, só Paper/Purpur), **Túmulos** (AxGraves no Paper, Universal Graves no Fabric), **Lista de jogadores** (TAB), **Chat de voz** (Simple Voice Chat; precisa da porta UDP 24454 e do mod nos jogadores, desmarcado por padrão) e **Mundo pré-gerado** (Chunky). O painel mostra os comandos dos jogadores e tem ações rápidas que mandam comandos ao console: abrir o editor de cargos, tornar alguém admin ou VIP, dar blocos de proteção, pré-gerar 2.000/5.000 blocos, recarregar o TAB.
  - Funciona em Paper, Purpur, Fabric e Quilt (o que não existe para o software fica desmarcado). Testado num Paper 1.21.11 de verdade: os 6 plugins padrão ligaram e as ações rápidas funcionaram.
- **.GG** (servidores grandes, tipo Hypixel): aparece como **Em breve**.
- Aplicar ou trocar de pack só com o servidor desligado. A troca só mexe nos projetos que o próprio pack instala: as dependências (Fabric API, Polymer…) e o que a pessoa instalou continuam. **Remover pack** tira os plugins do pack. Se o software mudar, o painel avisa o que falta e oferece **Reinstalar o que falta**.
- O pack escolhido fica em `servers.json` (`app`). API: `GET /api/servers/<id>/apps` e `POST /api/servers/<id>/apps` com `{"pack": "smp"|"none", "mode": "unmodified"|"modified", "features": [...]}`. Aplicar um pack tira o selo Confiável do Explorar, como mexer em mods.

## Jogar

Neste PC, use `localhost:PORTA` (a porta aparece no painel, começando em 25565).

### Amigos de fora: endereço público (playit.gg)

Sem abrir porta no roteador. Na aba **Servidor** de um servidor do plano Grátis, o cartão **Jogar com amigos** faz tudo:

1. **Ligar ao playit.gg** (só o administrador, uma vez): abre um link do playit.gg onde você entra (ou cria uma conta grátis) e aprova o AethelHost. A tela percebe sozinha quando termina. A chave do agente fica em `data/playit.json` (não compartilhe).
2. Ative **Endereço público** no servidor. Ao **Iniciar**, o AethelHost baixa o programa oficial do playit (versão 0.17.1 fixa, do GitHub oficial deles, com o SHA-256 conferido; ~5 MB, só na primeira vez, em `data/tools/playit/`), cria um túnel "Minecraft Java" só para esse servidor e mostra o endereço (ex.: `algo.joinmc.link`) com botão Copiar.
3. O programa do playit roda só enquanto houver servidor público ligado e é encerrado 1 minuto depois do último. Excluir o servidor apaga o túnel dele no playit.

Notas: o plano grátis do playit tem limite de túneis; o endereço é estável enquanto o túnel existir; qualquer pessoa com o endereço pode tentar entrar, então use a lista de permitidos (aba Jogadores) para deixar só os amigos. Desligar o playit.gg (link no cartão) remove a chave deste PC; para apagar o agente de vez, use playit.gg/account/agents. Suporte: Windows x64 e Linux (amd64/arm64); só foi testado até a etapa de aprovação com a API real, o resto com um playit de mentira.
