<template>
  <Transition name="rui-gaveta">
    <div
      v-if="modelValue"
      class="rui-gaveta"
      :style="estiloDoAcento(acento)"
      @keydown.esc.stop.prevent="fechar"
    >
      <div class="rui-gaveta__veu" aria-hidden="true" @click="fechar" />
      <section
        :id="idDoPainel || undefined"
        ref="painel"
        class="rui-gaveta__painel"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="idDoTitulo"
        tabindex="-1"
        :style="[
          estiloDaArea,
          arraste < 0
            ? { transform: `translateX(${emRtl ? -arraste : arraste}px)`, transition: 'none' }
            : null,
        ]"
        @pointerdown="comecarArraste"
        @pointermove="arrastar"
        @pointerup="soltar"
        @pointercancel="cancelarArraste"
      >
        <header class="rui-gaveta__cabeca">
          <RosIcone v-if="icone" :nome="icone" :tamanho="22" class="rui-gaveta__icone" />
          <h2 :id="idDoTitulo" class="rui-gaveta__titulo">{{ titulo }}</h2>
          <RosBotao icone="close" :rotulo="rotuloFechar" @click="fechar" />
        </header>
        <div class="rui-gaveta__corpo">
          <slot />
        </div>
        <div v-if="$slots.rodape" class="rui-gaveta__rodape">
          <slot name="rodape" />
        </div>
      </section>
    </div>
  </Transition>
</template>

<script setup>
// A gaveta que entra pela lateral, com o menu do app no celular (a `ROSDrawer` do RoqueOS).
//
// Mora DENTRO do app, como a folha: cobre a área do app, não a tela, e não mexe no
// `document`. No celular a janela do app já ocupa a tela, e a diferença para a do RoqueOS é
// só a faixa do cabeçalho da janela, que continua à mostra. A raiz do app precisa de
// posição que não seja `static`.
//
// 280px, ou 85% da largura quando o app é estreito. Fecha pelo Esc, pelo véu, pelo fechar e
// arrastando o painel para a lateral além de um terço da largura dele; devolve o foco para
// quem abriu. Em RTL ela entra pela direita (o `:dir(rtl)` do CSS e a direção calculada no
// arraste olham a mesma coisa).
import { computed, ref, useId, watch } from 'vue'
import RosIcone from './RosIcone.vue'
import RosBotao from './RosBotao.vue'
import { estiloDoAcento } from './acento.js'
import { useSobreposicao } from './sobreposicao.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  titulo: { type: String, required: true },
  icone: { type: String, default: '' },
  acento: { type: String, default: '' },
  /** O texto do botão de fechar, no idioma do app. */
  rotuloFechar: { type: String, required: true },
  /** O id do painel, para o `aria-controls` de quem abre. */
  idDoPainel: { type: String, default: '' },
  /**
   * A área segura que sobra para o app, em px: o `sistema.tela.areaSegura()` do app-sdk 0.4.0
   * (`{ topo, base, inicio, fim }`). A janela do app no RoqueOS já começa abaixo da barra de
   * status, então somar o inset do topo do aparelho desceria duas vezes. Sem ela, o topo
   * não ganha nada e a base fica com o inset do aparelho.
   */
  areaSegura: { type: Object, default: null },
})
const emit = defineEmits(['update:modelValue'])

const painel = ref(null)
const px = (n) => (Number.isFinite(n) && n > 0 ? `${n}px` : '0px')
const estiloDaArea = computed(() =>
  props.areaSegura
    ? {
        '--rui-gaveta-topo': px(props.areaSegura.topo),
        '--rui-gaveta-base': px(props.areaSegura.base),
      }
    : null,
)
const idDoTitulo = `rui-gaveta-${useId()}`
const fechar = () => emit('update:modelValue', false)

// Arrastar para a lateral, como a ROSDrawer: o gesto só vira arraste quando fica claro que é
// horizontal (10px, e mais de lado que para baixo). Até lá o toque é do que está embaixo: o
// item do menu recebe o clique, e a lista rola. Passou de um terço da largura, fecha.
const arraste = ref(0)
const emRtl = ref(false)
const arrastando = ref(false)
let inicio = null
function comecarArraste(e) {
  if (e.pointerType === 'mouse') return
  inicio = { x: e.clientX, y: e.clientY, id: e.pointerId, alvo: e.currentTarget }
  emRtl.value = getComputedStyle(e.currentTarget).direction === 'rtl'
}
function arrastar(e) {
  if (!inicio) return
  const dx = e.clientX - inicio.x
  const dy = e.clientY - inicio.y
  if (!arrastando.value) {
    if (Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy)) return
    arrastando.value = true
    inicio.alvo.setPointerCapture?.(inicio.id)
  }
  // Só para fora (para a esquerda, ou para a direita em RTL); a gaveta não passa do lugar.
  arraste.value = Math.min(0, emRtl.value ? -dx : dx)
}
function soltar(e) {
  if (!inicio) return
  const largura = e.currentTarget?.getBoundingClientRect?.().width || 280
  const passou = arrastando.value && -arraste.value > largura / 3
  if (passou) {
    // Sai de onde o dedo largou: o deslocamento fica até a gaveta ir embora.
    inicio = null
    arrastando.value = false
    fechar()
    return
  }
  cancelarArraste()
}
function cancelarArraste() {
  inicio = null
  arrastando.value = false
  arraste.value = 0
}
watch(
  () => props.modelValue,
  (aberta) => {
    if (aberta) cancelarArraste()
  },
)

useSobreposicao(() => props.modelValue, painel)
</script>

<style scoped>
.rui-gaveta {
  position: absolute;
  inset: 0;
  z-index: 50;
  display: flex;
}

.rui-gaveta__veu {
  position: absolute;
  inset: 0;
  background: rgba(var(--ros-scrim-rgb, 0, 0, 0), 0.5);
}

.rui-gaveta__painel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(280px, 85%);
  height: 100%;
  padding: calc(var(--ros-space-3, 12px) + var(--rui-gaveta-topo, 0px)) var(--ros-space-3, 12px)
    calc(
      var(--ros-space-3, 12px) +
        var(--rui-gaveta-base, var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))
    );
  color: rgba(var(--ros-text-rgb, 255, 255, 255), 0.95);
  /* Opaca: o menu fica em cima da lista do app, e com qualquer transparência o texto de baixo
     aparecia entre os itens da gaveta (QA das Notas, 28/11/2026). */
  background: rgb(var(--ros-surface-0-rgb, 30, 30, 30));
  box-shadow: 12px 0 40px rgba(var(--ros-shadow-rgb, 0, 0, 0), 0.45);
  outline: none;
  touch-action: pan-y;
  /* A volta ao lugar quando o arraste não passou do limite. */
  transition: transform var(--ros-duration-fast, 0.15s) ease;
}

[data-ros-tema='claro'] .rui-gaveta__painel {
  background: rgb(var(--ros-surface-1-rgb, 250, 250, 252));
}

.rui-gaveta__cabeca {
  display: flex;
  align-items: center;
  gap: var(--ros-space-2, 8px);
  padding-block-end: var(--ros-space-3, 12px);
}

.rui-gaveta__icone {
  color: rgb(var(--ros-app-accent-text-rgb, 108, 178, 255));
}

.rui-gaveta__titulo {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: var(--ros-text-lg, 16px);
  font-weight: var(--ros-font-semibold, 600);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rui-gaveta__corpo {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: var(--ros-space-4, 16px);
}

.rui-gaveta__rodape {
  flex: none;
  padding-block-start: var(--ros-space-3, 12px);
  border-top: 1px solid var(--ros-divider, rgba(255, 255, 255, 0.1));
}

.rui-gaveta-enter-active,
.rui-gaveta-leave-active {
  transition: opacity var(--ros-duration-normal, 0.25s) ease;
}

.rui-gaveta-enter-active .rui-gaveta__painel,
.rui-gaveta-leave-active .rui-gaveta__painel {
  transition: transform var(--ros-duration-normal, 0.25s) var(--ros-ease-default, ease);
}

.rui-gaveta-enter-from,
.rui-gaveta-leave-to {
  opacity: 0;
}

.rui-gaveta-enter-from .rui-gaveta__painel,
.rui-gaveta-leave-to .rui-gaveta__painel {
  transform: translateX(-100%);
}

.rui-gaveta-enter-from:dir(rtl) .rui-gaveta__painel,
.rui-gaveta-leave-to:dir(rtl) .rui-gaveta__painel {
  transform: translateX(100%);
}

@media (prefers-reduced-motion: reduce) {
  .rui-gaveta-enter-active,
  .rui-gaveta-leave-active,
  .rui-gaveta-enter-active .rui-gaveta__painel,
  .rui-gaveta-leave-active .rui-gaveta__painel {
    transition: none;
  }
}
</style>
