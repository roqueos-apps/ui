# Changelog

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), e o projeto
usa [versionamento semântico](https://semver.org/lang/pt-BR/): componente ou prop nova é
versão menor; mudar o que um componente faz com a mesma prop, ou tirar uma, é versão maior.

## [Não lançado]

## [0.8.2] - 2026-11-28

### Corrigido

- **A gaveta é opaca.** O painel da `RosGaveta` era 97% opaco no escuro e 84% no claro, e o
  texto da lista do app aparecia entre os itens do menu (QA das Notas na casca). Agora ele é a
  superfície do tema, cheia, nos dois.

## [0.8.1] - 2026-11-28

### Corrigido

- **A gaveta não desce o topo duas vezes.** O painel da `RosGaveta` somava o
  `env(safe-area-inset-top)` do aparelho, e a janela do app no RoqueOS já começa abaixo da barra
  de status: num iPhone, o menu do celular ganhava no topo um vão do tamanho dela. A gaveta e a
  `RosCasca` aceitam `areaSegura` (o `sistema.tela.areaSegura()` do app-sdk 0.4.0), que dá o
  respiro de cima e de baixo; sem ela, o topo não ganha nada e a base fica com o inset do
  aparelho. O `casca.spec.js` reprova qualquer arquivo do kit com o inset do topo cru, como o
  `jogo-area-segura-do-topo.spec.js` do RoqueOS, que achou o defeito.

## [0.8.0] - 2026-11-28

A casca de app, para um app de fora ter o mesmo menu dos de dentro do RoqueOS. Tudo novo:
nenhum componente que existia mudou.

### Adicionado

- **`RosCasca`**: o menu da esquerda que abre (com a largura que a pessoa arrasta), recolhe
  num trilho de 64 px e esconde, e que no celular vira cabeçalho com gaveta. Os estados, os
  números e o comportamento são os da `ROSAppShell` do RoqueOS: compacta abaixo de 560 px,
  trilho sozinho quando o conteúdo ficaria com menos de 480, divisor pelas setas, Home e End,
  menu escondido fora do Tab. O app passa `celular` (do `sistema.tela`), `guardar` (sobre o
  `sistema.armazenamento`, chave `casca`) e os `textos`; o Cmd/Ctrl+B ele registra pelo
  `sistema.atalhos` e chama `alternar()`, porque o kit não escuta a `window`.
- **`RosGaveta`**, **`RosCabecalhoMovel`**, **`RosItemDeNavegacao`** e **`RosSecao`**: a gaveta
  dentro do app (passa no `testarSobreposicao`), a faixa do celular, o item que sabe se está no
  trilho ou na gaveta e o grupo com título.
- **`useCasca`** e os números da casca, iguais aos do `app-sdk` 0.4.0 (`test/casca.spec.js`
  reprova quando a cópia se afasta).
- **`testarCasca`** em `@roqueos-apps/ui/comportamento`: os cinco comportamentos da casca, para
  o RoqueOS rodar contra a `ROSAppShell` como já roda o de sobreposição.
- Ícones `first_page`, `last_page`, `menu_open` e `sell`.
- A vitrine do `yarn dev` ganha a casca, os cinco temas do RoqueOS (`?tema=`) e `?celular=1`.

### Mudado

- `devDependency` do `app-sdk` de 0.2.0 para 0.4.0: o `regras.spec.js` confere o kit contra a
  lista de variáveis do SDK instalado, e as peças novas usam as variáveis da 0.4.0 (accent da
  janela, escalas, superfícies), sempre com valor de reserva.
- A documentação segue o padrão da família (18/11/2026): inglês como principal em `docs/`, o par
  em português em `docs/pt-BR/`, declarados em `docs/docs.json`. O `README.md` e o
  `CONTRIBUTING.md` passam a ser em inglês; o português está em `README.pt-BR.md` e em
  `docs/pt-BR/CONTRIBUTING.md`. Entram começar, arquitetura, referência, operação, quando
  quebra, glossário, estender, integrações e testes, nos dois idiomas.
- O repo abriu (29/09/2026). O README deixa de mandar instalar pela chave SSH: o `github:`
  baixa por HTTPS, sem chave, e é como as Notas, o QR Code, o Quadro Branco e a Câmera instalam o
  kit agora.

## [0.7.0] - 2026-11-22

### Corrigido

- **O texto do kit passa de 4,5:1 no tema claro e no escuro.** O RoqueOS ganhou o tema claro
  (`data-ros-tema="claro"`, 22/11/2026), que vira texto, preenchimento e linha para preto e a
  superfície para 240, 240, 243, e o levantamento achou o kit contando com o fundo escuro:
  - `RosBotao` primário: o texto era preto fixo. No azul padrão dava 5,2:1, mas num acento
    escuro reprovava (o roxo #5856d6 dava 3,7:1). Sem `acento`, o primário passa a ser o azul de
    preenchimento do RoqueOS (#0062cc) com texto branco, 5,8:1; com `acento`, o kit escolhe
    branco ou preto pela cor do app, e o melhor dos dois nunca fica abaixo de 4,58:1.
  - A cor do app como tinta (o `RosBotao` ligado e os ícones da `RosFolha`, da `RosConfirmar` e
    do `RosVazio`): o #007aff dava 2,8:1 sobre o fundo do botão ligado no claro e 3,1:1 no
    escuro. Agora vai misturada à cor do texto do tema (`color-mix` com `--ros-text-rgb`), que
    clareia no escuro e escurece no claro, na maior proporção que passa nos dois. Para o azul
    padrão: 4,5:1 no escuro e 4,8:1 no claro sobre o fundo do botão ligado, 6,1:1 e 6,0:1
    sobre a superfície (eram 4,2:1 e 3,5:1).
  - `RosBotao` perigo: o vermelho do escuro (255, 59, 48) dava 3,5:1 com branco. O fundo vai a
    80% do vermelho do tema com preto: 5,2:1 no escuro e 8,6:1 no claro.
- A conta mora em `src/acento.js` e só põe propriedades do kit no `style`
  (`--rui-acento-tinta`, `--rui-acento-mistura`), nenhuma variável nova do contrato. O
  `test/contraste.spec.js` lê o CSS de cada componente, resolve as variáveis do tema escuro, do
  claro e as reservas, e mede com oito cores de app; sem a correção, 74 casos reprovam.

### Adicionado

- `?tema=claro` na vitrine do `yarn dev`, com as bases do tema claro do RoqueOS no `:root`.

## [0.6.0] - 2026-09-28

### Adicionado

- **`RosFolha` fecha arrastando a alça para baixo**, como o `ROSBottomSheet` do RoqueOS, com o
  mesmo limite (110 px): menos que isso, a folha volta ao lugar. As Notas (ajustes), a Câmera
  (ajustes) e o Quadro Branco (a folha do celular) fechavam assim dentro do núcleo e perderam o
  gesto na saída; a auditoria de paridade de 28/09/2026 achou. O arraste escuta só a alça, que
  prende o ponteiro: nada vai para o `window` nem para o `document`. Quem usa teclado continua
  com o Esc e o fechar. Teste em `test/componentes.spec.js`, 5 mutantes mortos.

## [0.5.0] - 2026-09-28

### Adicionado

- **`RosVazio` com `carregando`**: a barra que corre embaixo do título, o `ROSAppLoader
state="loading"` do RoqueOS. A Câmera ("Iniciando a câmera") e a Lousa ("Carregando quadro")
  tinham essa barra dentro do núcleo e ficaram com o estado parado na saída; a auditoria de
  paridade de 28/09/2026 achou. Com `leve` (o perfil leve do sistema) ou com movimento reduzido,
  a barra fica parada. Teste em `test/componentes.spec.js`, 3 mutantes mortos.

## [0.4.0] - 2026-09-28

### Adicionado

- 14 ícones para a Câmera (Goal 28): `photo_camera`, `flash_on`, `flash_off`, `cameraswitch`,
  `photo_library`, `videocam`, `timer`, `aspect_ratio`, `hd`, `grid_on`, `flip`, `straighten`,
  `no_photography` e `videocam_off`. São 70 no total, do mesmo `@quasar/extras` 1.18.0.

## [0.3.0] - 2026-09-28

### Adicionado

- 20 ícones para a Lousa (Goal 28): `dashboard`, `save`, `undo`, `redo`, `zoom_out`, `zoom_in`,
  `fit_screen`, `draw`, `edit`, `colorize`, `near_me`, `pan_tool`, `brush`, `horizontal_rule`,
  `arrow_right_alt`, `crop_square`, `circle`, `change_history`, `cleaning_services` e `menu`.
  São 56 no total, do mesmo `@quasar/extras` 1.18.0. A borracha da Lousa usava `ink_eraser`,
  que é do Material Symbols e não existe no Material Icons (nem na fonte que o RoqueOS carrega):
  entra `cleaning_services` no lugar.

## [0.2.1] - 2026-09-28

### Corrigido

- **O foco não cai mais no `body` quando quem abriu a sobreposição não aceita mais foco.** No QR
  Code, o "Limpar" da folha do histórico abre a confirmação e fica desabilitado quando o
  histórico esvazia: o foco voltava para o `body`, e o Esc e o Tab não chegavam mais na folha,
  que continuava aberta (medido no QA do `yarn dev`, Chromium). Agora ele vai para o primeiro
  focável da sobreposição onde quem abriu mora, ou para ela mesma. Teste em `test/foco.spec.js`,
  com 2 mutantes mortos.

## [0.2.0] - 2026-09-28

### Adicionado

- 11 ícones para o QR Code (Onda 4b do Goal 28): `qr_code_2`, `download`, `content_copy`,
  `share`, `history`, `email`, `phone`, `wifi`, `sms`, `text_fields` e `delete_sweep`. São 35
  no total, do mesmo `@quasar/extras` 1.18.0.

## [0.1.0] - 2026-09-27

Nasce com o que as Notas usam, para elas saírem do RoqueOS (Onda 4a do Goal 28).

### Adicionado

- `RosIcone`, `RosBotao`, `RosInterruptor`, `RosFolha`, `RosConfirmar` e `RosVazio`, sem
  Quasar, com as cores do tema pelas variáveis do contrato do `app-sdk` 0.2.0 e valor de
  reserva para o `yarn dev`.
- 24 ícones do Material Icons em `src/icones.js`, gerados por `scripts/icones.mjs`.
- `prenderFoco` e `focaveis`, que prendem e devolvem o foco sem mexer no `document`.
- `@roqueos-apps/ui/comportamento`: o contrato de comportamento executável de uma
  sobreposição (papel de diálogo, foco que entra, Esc que fecha, foco que volta, Tab que dá a
  volta), para o RoqueOS rodar contra os componentes dele.
- Testes que reprovam o kit que mexe no `document`, importa algo além de `vue`, usa variável
  `--ros-*` fora do contrato ou ícone fora da lista. 13 mutantes, 13 mortos.
