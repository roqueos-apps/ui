<template>
  <div
    ref="raiz"
    class="rui-casca"
    :class="[`rui-casca--${casca.modo.value}`, { 'rui-casca--arrastando': arrastando }]"
    :style="estiloDoAcento(acento)"
  >
    <nav
      v-if="!casca.compacto.value"
      :id="idDoMenu"
      class="rui-casca__menu"
      :aria-label="textos.navegacao"
      :inert="casca.modo.value === 'escondido' || undefined"
      :style="{ width: `${casca.larguraDoMenu.value}px` }"
    >
      <RegiaoDaCasca :trilho="trilho">
        <div class="rui-casca__dentro" :style="{ width: `${larguraDoDentro}px` }">
          <div class="rui-casca__marca">
            <span class="rui-casca__logo" aria-hidden="true">
              <RosIcone :nome="icone" :tamanho="22" />
            </span>
            <span v-if="!trilho" class="rui-casca__marca-textos">
              <span class="rui-casca__nome">{{ titulo }}</span>
              <span v-if="subtitulo" class="rui-casca__subtitulo">{{ subtitulo }}</span>
            </span>
            <RosBotao
              v-if="!trilho"
              icone="first_page"
              :rotulo="textos.recolher"
              class="rui-casca__recolher"
              @click="recolher"
            />
          </div>

          <div v-if="$slots['menu-topo']" class="rui-casca__topo">
            <slot name="menu-topo" :trilho="trilho" :compacto="false" />
          </div>

          <div class="rui-casca__lista">
            <slot name="menu" :trilho="trilho" :compacto="false" />
          </div>

          <div v-if="$slots['menu-rodape'] || trilho" class="rui-casca__rodape">
            <slot name="menu-rodape" :trilho="trilho" :compacto="false" />
            <RosBotao
              v-if="trilho"
              icone="last_page"
              :rotulo="textos.expandir"
              class="rui-casca__expandir"
              @click="expandir"
            />
          </div>
        </div>
      </RegiaoDaCasca>

      <div
        v-if="casca.modo.value === 'aberto'"
        class="rui-casca__divisor"
        role="separator"
        tabindex="0"
        aria-orientation="vertical"
        :aria-label="textos.largura"
        :aria-controls="idDoMenu"
        :aria-valuenow="casca.largura.value"
        :aria-valuemin="casca.limites[0]"
        :aria-valuemax="casca.limites[1]"
        @pointerdown="comecarArraste"
        @pointermove="arrastar"
        @pointerup="soltar"
        @pointercancel="soltar"
        @lostpointercapture="soltar"
        @keydown="casca.teclaDoDivisor"
      >
        <span class="rui-casca__divisor-linha" />
      </div>
    </nav>

    <section class="rui-casca__conteudo" :aria-labelledby="idDoTitulo">
      <RosCabecalhoMovel
        v-if="casca.compacto.value"
        :titulo="secao || titulo"
        :rotulo-menu="textos.menu"
        :expandido="casca.gaveta.value"
        :controla="casca.gaveta.value ? idDaGaveta : ''"
        @abrir="casca.abrirGaveta"
      >
        <template v-if="$slots['acoes-celular']" #acao>
          <slot name="acoes-celular" />
        </template>
      </RosCabecalhoMovel>

      <div v-else class="rui-casca__barra" role="toolbar" :aria-label="textos.ferramentas">
        <RosBotao
          :icone="casca.menuVisivel.value ? 'menu_open' : 'menu'"
          :rotulo="casca.menuVisivel.value ? textos.esconder : textos.mostrar"
          :aria-expanded="casca.menuVisivel.value ? 'true' : 'false'"
          :aria-controls="idDoMenu"
          class="rui-casca__alternar"
          @click="alternar"
        />
        <h2 :id="idDoTitulo" class="rui-casca__titulo">{{ secao || titulo }}</h2>
        <slot name="barra" />
      </div>
      <h2 v-if="casca.compacto.value" :id="idDoTitulo" class="rui-casca__titulo-oculto">
        {{ secao || titulo }}
      </h2>

      <div class="rui-casca__corpo">
        <slot :compacto="casca.compacto.value" />
      </div>
    </section>

    <RosGaveta
      v-if="casca.compacto.value"
      v-model="casca.gaveta.value"
      :titulo="titulo"
      :icone="icone"
      :acento="acento"
      :rotulo-fechar="textos.fechar"
      :id-do-painel="idDaGaveta"
      :area-segura="areaSegura"
    >
      <RegiaoDaCasca gaveta>
        <div v-if="$slots['menu-topo']" class="rui-casca__topo rui-casca__topo--gaveta">
          <slot name="menu-topo" :trilho="false" :compacto="true" />
        </div>
        <slot name="menu" :trilho="false" :compacto="true" />
      </RegiaoDaCasca>
      <template v-if="$slots['menu-rodape']" #rodape>
        <RegiaoDaCasca gaveta>
          <slot name="menu-rodape" :trilho="false" :compacto="true" />
        </RegiaoDaCasca>
      </template>
    </RosGaveta>
  </div>
</template>

<script setup>
// A CASCA DE APP: o menu da esquerda que abre, recolhe num trilho de ícones e esconde, e
// que no celular vira um cabeçalho com gaveta (a `ROSAppShell` do RoqueOS).
//
// O estado mora em `src/casca.js` (o mesmo do `useAppShell` de lá). O app passa:
//   - `celular`: o `sistema.tela.modo() === 'celular'` do app-sdk, que é a decisão do
//     sistema pela largura da tela (a casca ainda vira compacta sozinha numa janela estreita);
//   - `guardar`: `{ ler, gravar }` ligado ao `sistema.armazenamento`, para lembrar o menu;
//   - `textos`: o que o kit escreve, no idioma do app (o kit não tem idioma).
// O atalho Cmd/Ctrl+B o app registra pelo `sistema.atalhos` (a constante `ATALHO_DA_CASCA`
// do SDK) e chama `alternar()` desta casca: o kit não escuta a `window`.
//
// Mora dentro da raiz do app e não mexe no `document`. A gaveta é a `RosGaveta`, dentro do app.
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, useId, watch } from 'vue'
import RosIcone from './RosIcone.vue'
import RosBotao from './RosBotao.vue'
import RosGaveta from './RosGaveta.vue'
import RosCabecalhoMovel from './RosCabecalhoMovel.vue'
import { estiloDoAcento } from './acento.js'
import { LARGURA_DO_TRILHO, RegiaoDaCasca, useCasca } from './casca.js'

const props = defineProps({
  titulo: { type: String, required: true },
  subtitulo: { type: String, default: '' },
  icone: { type: String, required: true },
  /** O nome da seção aberta, para o título da barra e do cabeçalho do celular. */
  secao: { type: String, default: '' },
  acento: { type: String, default: '' },
  celular: { type: Boolean, default: false },
  limites: { type: Array, default: () => [200, 320] },
  larguraPadrao: { type: Number, default: 240 },
  modoPadrao: {
    type: String,
    default: 'aberto',
    validator: (v) => ['aberto', 'trilho', 'escondido'].includes(v),
  },
  guardar: { type: Object, default: null },
  /** O `sistema.tela.areaSegura()` do app, que a gaveta respeita no celular. */
  areaSegura: { type: Object, default: null },
  /**
   * `{ navegacao, ferramentas, menu, mostrar, esconder, recolher, expandir, largura, fechar }`,
   * no idioma do app.
   */
  textos: {
    type: Object,
    required: true,
    validator: (t) =>
      [
        'navegacao',
        'ferramentas',
        'menu',
        'mostrar',
        'esconder',
        'recolher',
        'expandir',
        'largura',
        'fechar',
      ].every((k) => typeof t?.[k] === 'string' && t[k].trim()),
  },
})

const raiz = ref(null)
const larguraDaRaiz = ref(0)
let observador = null
onMounted(() => {
  // A caixa de layout (`offsetWidth`), e não o retângulo na tela: medida durante uma
  // transformação de escala (a janela abrindo) encolhia a casca, e o ResizeObserver não
  // avisa de novo quando a escala volta a 1 (o Goal 71 do RoqueOS, no useElementSize).
  const medir = () => (larguraDaRaiz.value = raiz.value?.offsetWidth || 0)
  medir()
  if (typeof ResizeObserver === 'function') {
    observador = new ResizeObserver(medir)
    observador.observe(raiz.value)
  }
})
onBeforeUnmount(() => observador?.disconnect())

const emRtl = () => (raiz.value ? getComputedStyle(raiz.value).direction === 'rtl' : false)
const casca = useCasca({
  celular: () => props.celular,
  larguraDaRaiz,
  limites: props.limites,
  larguraPadrao: props.larguraPadrao,
  modoPadrao: props.modoPadrao,
  guardar: props.guardar,
  rtl: emRtl,
})
provide('rui-casca', { aoNavegar: casca.aoNavegar })

const trilho = computed(() => casca.modo.value === 'trilho')
const larguraDoDentro = computed(() => (trilho.value ? LARGURA_DO_TRILHO : casca.largura.value))

const uid = useId()
const idDoMenu = `rui-casca-menu-${uid}`
const idDaGaveta = `rui-casca-gaveta-${uid}`
const idDoTitulo = `rui-casca-titulo-${uid}`

// O divisor arrasta com o ponteiro preso nele: nada vai para a `window`.
const arrastando = ref(false)
let inicioX = 0
let inicioLargura = 0
let rtl = false
function comecarArraste(e) {
  // Só o botão principal: o direito abre o menu de contexto, não redimensiona.
  if (e.button !== undefined && e.button !== 0) return
  e.preventDefault?.()
  arrastando.value = true
  inicioX = e.clientX
  inicioLargura = casca.largura.value
  rtl = emRtl()
  e.currentTarget.setPointerCapture?.(e.pointerId)
}
function arrastar(e) {
  if (!arrastando.value) return
  const dx = e.clientX - inicioX
  casca.definirLargura(inicioLargura + (rtl ? -dx : dx))
}
function soltar() {
  if (!arrastando.value) return
  arrastando.value = false
  casca.soltarDivisor()
}

// O divisor some quando o menu deixa de estar aberto no meio do arraste (o trilho automático
// pega a janela estreita): ele levava a captura do ponteiro, e o arraste ficaria preso.
watch(casca.modo, (modo) => {
  if (modo !== 'aberto') soltar()
})

// O foco não cai no <body> quando o botão apertado some: vai para o botão que faz o contrário,
// e, quando o menu esconde com o foco dentro dele, para o botão que o mostra de novo.
const focar = async (seletor) => {
  await nextTick()
  raiz.value?.querySelector(seletor)?.focus()
}
function recolher() {
  casca.recolher()
  focar('.rui-casca__expandir')
}
function expandir() {
  casca.expandir()
  focar('.rui-casca__recolher')
}
function alternar() {
  const dentroDoMenu = raiz.value?.querySelector('nav')?.contains(document.activeElement)
  casca.alternar()
  if (dentroDoMenu && casca.modo.value === 'escondido') focar('.rui-casca__alternar')
}
// A janela alargou com a gaveta aberta: a gaveta e o botão que a abriu somem juntos.
watch(casca.compacto, (compacto) => {
  if (!compacto && document.activeElement === document.body) focar('.rui-casca__alternar')
})

defineExpose({
  alternar,
  recolher,
  expandir,
  abrirGaveta: casca.abrirGaveta,
  fecharGaveta: casca.fecharGaveta,
  modo: casca.modo,
  compacto: casca.compacto,
  largura: casca.largura,
  larguraDoMenu: casca.larguraDoMenu,
  gaveta: casca.gaveta,
})
</script>

<style scoped>
.rui-casca {
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  color: rgba(var(--ros-text-rgb, 255, 255, 255), 0.95);
}

.rui-casca__menu {
  position: relative;
  flex: none;
  display: flex;
  background: rgba(var(--ros-scrim-rgb, 0, 0, 0), 0.14);
  transition: width var(--ros-duration-normal, 0.25s) ease;
}

[data-ros-tema='claro'] .rui-casca__menu {
  background: rgba(var(--ros-surface-1-rgb, 250, 250, 252), 0.3);
}

.rui-casca--arrastando .rui-casca__menu {
  transition: none;
}

.rui-casca--escondido .rui-casca__menu {
  overflow: hidden;
}

.rui-casca--trilho .rui-casca__menu {
  border-inline-end: 1px solid var(--ros-divider, rgba(255, 255, 255, 0.1));
}

.rui-casca__dentro {
  flex: none;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  overflow: hidden;
}

.rui-casca__marca {
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
  padding-block: var(--ros-space-4, 16px);
  padding-inline: var(--ros-space-4, 16px) var(--ros-space-3, 12px);
  border-bottom: 1px solid var(--ros-divider, rgba(255, 255, 255, 0.1));
}

.rui-casca--trilho .rui-casca__marca {
  justify-content: center;
  padding-inline: 0;
}

.rui-casca__logo {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--ros-radius-md, 12px);
  background: rgba(var(--ros-app-accent-rgb, 0, 122, 255), 0.2);
  color: rgb(var(--ros-app-accent-text-rgb, 108, 178, 255));
}

.rui-casca__marca-textos {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.rui-casca__nome {
  font-size: var(--ros-text-lg, 16px);
  font-weight: var(--ros-font-semibold, 600);
  letter-spacing: -0.3px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rui-casca__subtitulo {
  margin-top: 2px;
  font-size: var(--ros-text-xs, 11px);
  font-weight: var(--ros-font-semibold, 600);
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: rgba(var(--ros-text-rgb, 255, 255, 255), 0.64);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rui-casca__recolher {
  flex: none;
}

.rui-casca__topo {
  flex: none;
  padding: var(--ros-space-3, 12px) var(--ros-space-3, 12px) 0;
}

.rui-casca__topo--gaveta {
  padding: 0 0 var(--ros-space-2, 8px);
}

.rui-casca--trilho .rui-casca__topo {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.rui-casca__lista {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--ros-space-4, 16px);
  min-height: 0;
  padding: var(--ros-space-4, 16px) var(--ros-space-3, 12px);
  overflow-x: hidden;
  overflow-y: auto;
}

.rui-casca--trilho .rui-casca__lista {
  align-items: center;
  padding-inline: 0;
}

.rui-casca__rodape {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 10px;
  padding: var(--ros-space-4, 16px);
  border-top: 1px solid var(--ros-divider, rgba(255, 255, 255, 0.1));
}

.rui-casca--trilho .rui-casca__rodape {
  align-items: center;
  padding: var(--ros-space-3, 12px) 0 var(--ros-space-4, 16px);
}

.rui-casca__divisor {
  position: absolute;
  inset-block: 0;
  inset-inline-end: -4px;
  z-index: 2;
  display: flex;
  justify-content: center;
  width: 8px;
  cursor: col-resize;
  touch-action: none;
  outline: none;
}

.rui-casca__divisor-linha {
  width: 1px;
  height: 100%;
  background: var(--ros-divider, rgba(255, 255, 255, 0.1));
  transition: background var(--ros-duration-fast, 0.15s) ease;
}

.rui-casca__divisor:hover .rui-casca__divisor-linha,
.rui-casca__divisor:focus-visible .rui-casca__divisor-linha,
.rui-casca--arrastando .rui-casca__divisor-linha {
  width: 2px;
  background: rgb(var(--ros-app-accent-text-rgb, 108, 178, 255));
}

.rui-casca__conteudo {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  background: rgba(var(--ros-surface-0-rgb, 30, 30, 30), 0.9);
}

[data-ros-tema='claro'] .rui-casca__barra {
  background: rgba(var(--ros-surface-1-rgb, 250, 250, 252), 0.8);
}

[data-ros-tema='claro'] .rui-casca__conteudo {
  background: rgba(var(--ros-surface-1-rgb, 250, 250, 252), 0.92);
}

.rui-casca__barra {
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
  height: 52px;
  min-width: 0;
  padding-inline: var(--ros-space-3, 12px) var(--ros-space-4, 16px);
  border-bottom: 1px solid var(--ros-divider, rgba(255, 255, 255, 0.1));
  background: rgba(var(--ros-surface-0-rgb, 30, 30, 30), 0.72);
}

.rui-casca__titulo {
  flex: 0 1 auto;
  min-width: 0;
  margin: 0;
  font-size: var(--ros-text-lg, 16px);
  font-weight: var(--ros-font-semibold, 600);
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rui-casca__titulo-oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.rui-casca__corpo {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

@media (prefers-reduced-motion: reduce) {
  .rui-casca__menu {
    transition: none;
  }
}
</style>
