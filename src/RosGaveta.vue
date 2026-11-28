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
        :style="
          arraste < 0
            ? { transform: `translateX(${emRtl ? -arraste : arraste}px)`, transition: 'none' }
            : null
        "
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
// quem abriu. Em RTL ela entra pela direita (o `inset-inline-start` do CSS cuida).
import { ref, useId } from 'vue'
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
})
const emit = defineEmits(['update:modelValue'])

const painel = ref(null)
const idDoTitulo = `rui-gaveta-${useId()}`
const fechar = () => emit('update:modelValue', false)

// Arrastar para a lateral: o dedo puxa o painel; passou de um terço, fecha.
const arraste = ref(0)
let inicio = null
const emRtl = ref(false)
function comecarArraste(e) {
  if (e.pointerType === 'mouse' || e.target.closest?.('button, a, input, textarea, select')) return
  inicio = e.clientX
  emRtl.value = getComputedStyle(e.currentTarget).direction === 'rtl'
  arraste.value = 0
  e.currentTarget.setPointerCapture?.(e.pointerId)
}
function arrastar(e) {
  if (inicio === null) return
  const dx = e.clientX - inicio
  // Só para fora (para a esquerda, ou para a direita em RTL); a gaveta não passa do lugar.
  arraste.value = Math.min(0, emRtl.value ? -dx : dx)
}
function soltar(e) {
  if (inicio === null) return
  const largura = e.currentTarget?.getBoundingClientRect?.().width || 280
  const passou = -arraste.value > largura / 3
  cancelarArraste()
  if (passou) fechar()
}
function cancelarArraste() {
  inicio = null
  arraste.value = 0
}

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
  padding: calc(
      var(--ros-space-3, 12px) + var(--safe-area-inset-top, env(safe-area-inset-top, 0px))
    )
    var(--ros-space-3, 12px)
    calc(var(--ros-space-3, 12px) + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)));
  color: rgba(var(--ros-text-rgb, 255, 255, 255), 0.95);
  background: rgba(var(--ros-surface-0-rgb, 30, 30, 30), 0.97);
  box-shadow: 12px 0 40px rgba(var(--ros-shadow-rgb, 0, 0, 0), 0.45);
  outline: none;
  touch-action: pan-y;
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

[dir='rtl'] .rui-gaveta-enter-from .rui-gaveta__painel,
[dir='rtl'] .rui-gaveta-leave-to .rui-gaveta__painel {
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
