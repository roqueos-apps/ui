# ui

_Português | [English](README.md)_

O kit de interface dos apps do [RoqueOS](https://roqueos.com.br): o ícone pelo nome, o botão,
o interruptor, a folha de ajustes, a confirmação e o estado vazio, para um app que mora fora
do RoqueOS parecer e se comportar como um de dentro. Só Vue: sem Quasar e sem nada do
RoqueOS.

![A vitrine do kit no yarn dev: os ícones, os botões, o interruptor, o estado vazio e a folha de ajustes aberta](docs/capa.jpg)

## Por que existe

Os apps do RoqueOS estão saindo do repositório do sistema, que é fechado, para repos próprios
na organização [roqueos-apps](https://github.com/roqueos-apps), falando com ele pelo
[`app-sdk`](https://github.com/roqueos-apps/app-sdk). Dentro do RoqueOS eles desenhavam a tela
com os componentes do sistema (`ROSModal`, `ROSBottomSheet`, `q-icon`), que dependem do Quasar
e das stores; fora, esses componentes não existem. Este kit é o que eles usam no lugar.

Ele nasceu com as Notas (Onda 4a do Goal 28, 27/09/2026) e cresce com o próximo app que
precisar de mais: componente sem app que o use não se testa contra uso real.

## Arquitetura

```mermaid
flowchart LR
  K[ui<br/>componentes Vue] -->|dependência git, tag| A[App<br/>ex.: notas]
  S[app-sdk<br/>VARIAVEIS_DO_SISTEMA] -->|as variáveis de tema que o kit pode usar| K
  A -->|mount| R[RoqueOS<br/>tema, janela]
  C[src/comportamento.js<br/>foco, Esc, Tab] -->|roda contra| K
  C -->|roda contra| F[ROSModal e ROSBottomSheet<br/>no RoqueOS]
```

- O app instala o kit como dependência git pinada por tag, e o Vite do RoqueOS compila o
  fonte, como compila o app.
- As cores vêm do tema do RoqueOS pelas variáveis que o contrato do `app-sdk` lista
  (`--ros-fill-rgb`, `--ros-text-rgb`...), sempre com um valor de reserva, para o app ficar
  igual no `yarn dev`, fora do RoqueOS. A cor do app entra por prop (`acento`).
- O texto passa de 4,5:1 nos dois temas, escuro e claro. Sobre a cor do app o kit escolhe
  branco ou preto; a cor do app como tinta (o botão ligado, o ícone da folha) vai misturada à
  cor do texto do tema, que clareia no escuro e escurece no claro (`src/acento.js`).
  `test/contraste.spec.js` mede a partir do CSS de cada componente.
- O texto de cada componente vem por prop, já no idioma do app. O kit não tem idioma.

O quadro inteiro, com os fluxos e as decisões de design, está em
[docs/pt-BR/ARQUITETURA.md](docs/pt-BR/ARQUITETURA.md).

## Os componentes

| Componente                                            | Para quê                                                                                                                   | O que garante                                                                                                                                    |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `RosIcone`                                            | ícone do Material Icons pelo nome (`nome`)                                                                                 | os traços da fonte que o RoqueOS usa; nome fora de `ICONES` é aviso do Vue; decorativo                                                           |
| `RosBotao`                                            | `primario`, `fantasma` ou `perigo`                                                                                         | botão só de ícone leva `rotulo` como `aria-label`; alternar (`ligado`) diz `aria-pressed`                                                        |
| `RosInterruptor`                                      | liga e desliga (`v-model`)                                                                                                 | `role="switch"` com `aria-checked`; Espaço, Enter e o OK da TV alternam; anda ao contrário em RTL                                                |
| `RosFolha`                                            | ajustes e escolhas, subindo de baixo                                                                                       | diálogo modal com título; foco entra, fica e volta; Esc, véu, fechar e a alça arrastada para baixo fecham                                        |
| `RosConfirmar`                                        | a pergunta antes do que não tem volta                                                                                      | `alertdialog`; abre com o foco no Cancelar; Esc e véu cancelam; `perigo` pinta de vermelho                                                       |
| `RosVazio`                                            | o estado vazio ("Nenhuma nota ainda"), e o carregando com `carregando`                                                     | `role="status"`, ícone na cor do app, ação no slot; `carregando` põe a barra que corre (parada com `leve` ou movimento reduzido)                 |
| `RosCasca`                                            | a casca de app: o menu da esquerda que abre, recolhe num trilho de 64 px e esconde, e vira cabeçalho com gaveta no celular | os mesmos estados e números da `ROSAppShell` do RoqueOS; divisor pelo mouse e pelo teclado; menu escondido é `inert`; provado pelo `testarCasca` |
| `RosGaveta`                                           | a gaveta lateral com o menu no celular                                                                                     | diálogo modal dentro do app; o foco entra, fica e volta; Esc, véu, fechar e arrastar além de um terço fecham                                     |
| `RosItemDeNavegacao`, `RosSecao`, `RosCabecalhoMovel` | itens e grupos do menu, e a faixa do celular                                                                               | só o ícone no trilho, com o rótulo para o leitor de tela; `aria-current`; alvos de 44 px no toque                                                |

`prenderFoco(el)` e `focaveis(el)` também saem do pacote, para o app que precisar prender o
foco num painel próprio. Cada prop, evento e slot está em
[docs/pt-BR/REFERENCIA.md](docs/pt-BR/REFERENCIA.md).

### O que o kit não faz, de propósito

A folha e a confirmação moram **dentro da raiz do app** (que precisa de `position: relative`)
e cobrem a janela do app, não a tela. O kit nunca mexe no `document`: nenhum estilo no `body`,
nenhum listener no `document` ou na `window`, nenhum Teleport. O RoqueOS trava a rolagem do
`body` com um contador próprio quando abre um modal dele; um kit que também mexesse ali
destravaria a rolagem do sistema por baixo de um modal aberto. O Esc de uma folha aberta
também não sobe: com a folha aberta, o Esc é dela, não da janela.

### O mesmo comportamento dos dois lados

O RoqueOS continua com os componentes dele, e as duas famílias precisam se comportar igual.
[`src/comportamento.js`](src/comportamento.js) é o contrato de comportamento executável de uma
sobreposição: é diálogo modal para o leitor de tela, o foco entra ao abrir, o Esc fecha, o
foco volta para quem abriu, e o Tab não sai dela. O kit passa em tudo; o RoqueOS roda o mesmo
pacote contra o `ROSModal` e o `ROSBottomSheet`, e o que um lado ainda não cumpre fica
escrito, com o motivo, na lista `pular` do teste dele.

```js
import { describe, test, expect } from 'vitest'
import { testarSobreposicao } from '@roqueos-apps/ui/comportamento'

testarSobreposicao({ describe, test, expect }, { nome: 'RosFolha', montar })
```

O que nenhum teste automático cobre é o aparelho: o foco com o D-pad da TV e a folha com o
teclado do iPhone aberto entram no QA de aparelho de cada app.

## Como usar num app

```json
{ "dependencies": { "@roqueos-apps/ui": "github:roqueos-apps/ui#v0.6.0" } }
```

Sempre por tag, nunca por branch. O `github:` baixa por HTTPS e não pede chave.

```vue
<template>
  <div class="meu-app">
    <RosVazio v-if="vazio" icone="sticky_note_2" :titulo="t('vazio')" acento="#f59e0b" />
    <RosFolha v-model="ajustes" :titulo="t('ajustes')" :rotulo-fechar="t('fechar')">
      <RosInterruptor v-model="naMesa" :rotulo="t('naMesa')" acento="#f59e0b" />
    </RosFolha>
  </div>
</template>

<script setup>
import { RosFolha, RosInterruptor, RosVazio } from '@roqueos-apps/ui'
</script>

<style>
.meu-app {
  position: relative; /* a folha e a confirmação se prendem aqui */
}
</style>
```

A superfície do pacote (as duas exportações, a tag, a cópia única que o RoqueOS força) está em
[docs/pt-BR/INTEGRACOES.md](docs/pt-BR/INTEGRACOES.md).

## Como começar

Node 22 ou mais novo (o `.nvmrc` diz 24) e Yarn 1 (`packageManager` no `package.json`).

```bash
yarn install --ignore-scripts
yarn verificar   # lint, formato, testes e app check --sdk, o mesmo do CI e do pre-push
yarn dev         # a vitrine, com cada componente nos estados que importam (?dir=rtl, ?tema=claro)
node scripts/icones.mjs <caminho do @quasar/extras> nome_do_icone   # ícone novo
```

Passo a passo, com como saber que cada comando deu certo, em
[docs/pt-BR/COMECAR.md](docs/pt-BR/COMECAR.md).

## Estrutura

```text
src/
  index.js          o que o pacote exporta
  RosIcone.vue      RosBotao.vue  RosInterruptor.vue  RosFolha.vue  RosConfirmar.vue  RosVazio.vue
  acento.js         a cor do app com contraste nos dois temas
  icones.js         os ícones (gerado por scripts/icones.mjs)
  foco.js           prenderFoco e focaveis, sem mexer no document
  sobreposicao.js   o foco da folha e da confirmação
  comportamento.js  o contrato de comportamento executável de uma sobreposição
scripts/icones.mjs  gera src/icones.js a partir do @quasar/extras
dev/                a vitrine do yarn dev
test/               Vitest com jsdom: componentes, comportamento, documento, regras
```

## Onde ele se encaixa na família

O `app-sdk` define o contrato entre o RoqueOS e um app, inclusive as variáveis de tema que o
kit usa. O kit depende disso e de mais nada; os apps dependem dos dois. Quando o kit precisa
de uma variável de tema nova, ela entra primeiro no `app-sdk` (e o RoqueOS passa a reprovar
se ela sumir do tema), depois no kit, depois no app. A ordem está no grafo do `roqueos-kit`
(`roqueos-graph blast`).

## Estado e limites

Versão 0.6.0 ([CHANGELOG.md](CHANGELOG.md)), usada pelas Notas, pelo QR Code, pela Lousa e pela
Câmera, e pelo próprio RoqueOS, que roda o pacote de comportamento contra as sobreposições dele.
Seis componentes e 70 ícones. O gate roda no jsdom; o que só um aparelho de verdade mostra (o
D-pad da TV, o teclado do iPhone) é QA manual de cada app. Os limites conhecidos estão em
[docs/pt-BR/ARQUITETURA.md](docs/pt-BR/ARQUITETURA.md#9-limites-conhecidos).

## Documentação

Comece por [docs/pt-BR/INDEX.md](docs/pt-BR/INDEX.md), o mapa do que você quer para o documento
que responde. Nele: [como começar](docs/pt-BR/COMECAR.md),
[arquitetura](docs/pt-BR/ARQUITETURA.md), [referência](docs/pt-BR/REFERENCIA.md),
[operação](docs/pt-BR/OPERACAO.md), [quando quebra](docs/pt-BR/QUANDO-QUEBRA.md),
[glossário](docs/pt-BR/GLOSSARIO.md), [estender](docs/pt-BR/ESTENDER.md),
[integrações](docs/pt-BR/INTEGRACOES.md) e [testes](docs/pt-BR/TESTES.md). Cada documento tem
o par em inglês em [docs/](docs/INDEX.md).

## Contribuir

Leia o [CONTRIBUTING](docs/pt-BR/CONTRIBUTING.md). Todo commit leva `Signed-off-by` (DCO), e o
CI confere. Falha de segurança vai pelo [SECURITY.md](SECURITY.md), nunca por issue pública. O
código, os comentários e os commits são em português do Brasil; issue e PR em inglês são
bem-vindos.

## Licença

[MIT](LICENSE). Os ícones são do Material Icons (Apache-2.0); a origem está no
[ASSETS.md](ASSETS.md). O nome e a marca RoqueOS são da LEVELHARD e não fazem parte da licença.
