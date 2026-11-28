<template>
  <div
    class="rui-secao"
    :class="{ 'rui-secao--trilho': noTrilho }"
    role="group"
    :aria-label="titulo || undefined"
  >
    <div v-if="titulo && !noTrilho" class="rui-secao__titulo">
      <span class="rui-secao__texto">{{ titulo }}</span>
      <slot name="acao" />
    </div>
    <hr v-else-if="titulo && noTrilho" class="rui-secao__divisor" aria-hidden="true" />
    <div class="rui-secao__itens">
      <slot />
    </div>
  </div>
</template>

<script setup>
// Um grupo de itens do menu da casca, com título em caixa alta (o `ROSAppShellGroup` do
// RoqueOS). No trilho o título vira um traço, e o nome do grupo continua no `aria-label`.
import { computed, inject } from 'vue'

defineProps({
  titulo: { type: String, default: '' },
})

const local = inject('rui-casca-local', null)
const noTrilho = computed(() => Boolean(local?.trilho?.value))
</script>

<style scoped>
.rui-secao {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.rui-secao--trilho {
  align-items: center;
}

.rui-secao__titulo {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 24px;
  padding-inline: var(--ros-space-3, 12px) var(--ros-space-1, 4px);
  padding-block: 0 6px;
  font-size: var(--ros-text-xs, 11px);
  font-weight: var(--ros-font-semibold, 600);
  letter-spacing: 0.8px;
  text-transform: uppercase;
  color: rgba(var(--ros-text-rgb, 255, 255, 255), 0.64);
}

.rui-secao__texto {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rui-secao__divisor {
  width: 24px;
  margin: 4px 0 8px;
  border: 0;
  border-top: 1px solid var(--ros-divider, rgba(255, 255, 255, 0.1));
}

.rui-secao__itens {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.rui-secao--trilho .rui-secao__itens {
  align-items: center;
  gap: 4px;
}
</style>
