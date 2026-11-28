<template>
  <button
    type="button"
    class="rui-item"
    :class="{
      'rui-item--ativo': ativo,
      'rui-item--trilho': noTrilho,
      'rui-item--gaveta': naGaveta,
    }"
    :aria-current="ativo ? 'page' : undefined"
    :aria-label="noTrilho ? nomeNoTrilho : undefined"
    :title="noTrilho ? rotulo : undefined"
    :disabled="desabilitado || undefined"
    @click="aoClicar"
  >
    <span class="rui-item__icone">
      <RosIcone :nome="icone" :tamanho="20" />
      <span v-if="noTrilho && contagem" class="rui-item__ponto" aria-hidden="true" />
    </span>
    <span v-if="!noTrilho" class="rui-item__rotulo">{{ rotulo }}</span>
    <span v-if="!noTrilho && contagem" class="rui-item__conta">{{ contagem }}</span>
  </button>
</template>

<script setup>
// Um item do menu da casca (o `ROSAppShellItem` do RoqueOS). Uma peça só para o menu do
// desktop e para a gaveta do celular: dentro da `RosCasca` ele sabe sozinho se está no
// trilho (só o ícone, com o rótulo no `aria-label` e na dica) ou na gaveta (alvo maior), e,
// na gaveta, fecha a gaveta ao navegar. Fora de uma casca é um item de lista comum.
//
// O ativo leva `aria-current="page"` e a cor do app (o accent que a janela publica).
// `contagem` é o número ao lado do rótulo; no trilho vira um ponto.
import { computed, inject } from 'vue'
import RosIcone from './RosIcone.vue'

const props = defineProps({
  icone: { type: String, required: true },
  rotulo: { type: String, required: true },
  ativo: { type: Boolean, default: false },
  contagem: { type: [Number, String], default: null },
  desabilitado: { type: Boolean, default: false },
})
const emit = defineEmits(['click'])

const casca = inject('rui-casca', null)
const local = inject('rui-casca-local', null)
const noTrilho = computed(() => Boolean(local?.trilho?.value))
const naGaveta = computed(() => Boolean(local?.gaveta))
// No trilho a contagem vira um ponto sem texto: o número vai para o nome que o leitor lê.
const nomeNoTrilho = computed(() =>
  props.contagem === null || props.contagem === '' || props.contagem === 0
    ? props.rotulo
    : `${props.rotulo} (${props.contagem})`,
)

function aoClicar(evento) {
  emit('click', evento)
  casca?.aoNavegar()
}
</script>

<style scoped>
.rui-item {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--ros-space-2, 8px);
  width: 100%;
  height: 40px;
  padding-inline: var(--ros-space-1, 4px) var(--ros-space-3, 12px);
  border: 0;
  border-radius: var(--ros-radius-sm, 8px);
  background: transparent;
  color: rgba(var(--ros-text-rgb, 255, 255, 255), 0.95);
  font: inherit;
  font-size: var(--ros-text-base, 13px);
  font-weight: var(--ros-font-medium, 500);
  text-align: start;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background var(--ros-duration-fast, 0.15s) ease;
}

.rui-item:hover:not(:disabled) {
  background: rgba(var(--ros-fill-rgb, 255, 255, 255), 0.1);
}

.rui-item:focus-visible {
  outline: 2px solid rgb(var(--ros-app-accent-text-rgb, 108, 178, 255));
  outline-offset: 1px;
}

.rui-item:disabled {
  opacity: 0.45;
  cursor: default;
}

.rui-item--ativo,
.rui-item--ativo:hover:not(:disabled) {
  background: rgba(var(--ros-app-accent-rgb, 0, 122, 255), 0.18);
  color: rgb(var(--ros-app-accent-text-rgb, 108, 178, 255));
}

.rui-item--trilho {
  width: 40px;
  padding: 0;
  justify-content: center;
}

.rui-item--gaveta {
  min-height: 48px;
  height: auto;
  font-size: var(--ros-text-lg, 16px);
  border-radius: var(--ros-radius-md, 12px);
}

@media (pointer: coarse) {
  .rui-item {
    min-height: 44px;
  }
}

.rui-item__icone {
  position: relative;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
}

.rui-item__ponto {
  position: absolute;
  top: 5px;
  inset-inline-end: 4px;
  width: 7px;
  height: 7px;
  border-radius: var(--ros-radius-pill, 999px);
  background: rgb(var(--ros-app-accent-text-rgb, 108, 178, 255));
}

.rui-item__rotulo {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rui-item__conta {
  flex: none;
  font-size: var(--ros-text-xs, 11px);
  color: rgba(var(--ros-text-rgb, 255, 255, 255), 0.64);
  font-variant-numeric: tabular-nums;
}

.rui-item--ativo .rui-item__conta {
  color: inherit;
}
</style>
