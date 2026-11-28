<template>
  <header class="rui-cabecalho">
    <RosBotao
      icone="menu"
      :rotulo="rotuloMenu"
      class="rui-cabecalho__menu"
      :aria-expanded="expandido ? 'true' : 'false'"
      :aria-controls="controla || undefined"
      @click="$emit('abrir')"
    />
    <!-- Um span, e não um h2: o título da seção já é um cabeçalho escondido dentro da casca,
         e dois iguais seriam lidos duas vezes. -->
    <span class="rui-cabecalho__titulo">{{ titulo }}</span>
    <div class="rui-cabecalho__acao">
      <slot name="acao" />
    </div>
  </header>
</template>

<script setup>
// A faixa do topo no celular (o `ROSAppMobileHeader` do RoqueOS): o botão de menu que abre a
// gaveta, o título no meio e as ações do app à direita. Uma faixa só, como manda o padrão do
// RoqueOS: o que o desktop põe na barra, o celular põe aqui ou no menu da gaveta.
import RosBotao from './RosBotao.vue'

defineProps({
  titulo: { type: String, required: true },
  /** O texto do botão de menu, no idioma do app. */
  rotuloMenu: { type: String, required: true },
  expandido: { type: Boolean, default: false },
  controla: { type: String, default: '' },
})
defineEmits(['abrir'])
</script>

<style scoped>
.rui-cabecalho {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--ros-space-2, 8px);
  min-height: 52px;
  padding-inline: var(--ros-space-1, 4px) var(--ros-space-2, 8px);
  border-bottom: 1px solid var(--ros-divider, rgba(255, 255, 255, 0.1));
  background: rgba(var(--ros-surface-0-rgb, 30, 30, 30), 0.72);
}

[data-ros-tema='claro'] .rui-cabecalho {
  background: rgba(var(--ros-surface-1-rgb, 250, 250, 252), 0.8);
}

/* O alvo de toque de 44px, mesmo com o botão do kit menor. */
.rui-cabecalho__menu,
.rui-cabecalho__acao :deep(.rui-botao--so-icone) {
  min-width: 44px;
  min-height: 44px;
}

.rui-cabecalho__titulo {
  display: block;
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: var(--ros-text-lg, 16px);
  font-weight: var(--ros-font-semibold, 600);
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rui-cabecalho__acao {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: flex-end;
  gap: var(--ros-space-1, 4px);
  /* Sem ação, o espaço do lado direito iguala o botão de menu e o título fica no centro. */
  min-width: 44px;
}
</style>
