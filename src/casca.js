// O ESTADO DA CASCA DE APP: o menu da esquerda, o trilho e a gaveta (0.8.0).
//
// A mesma casca da `ROSAppShell` do RoqueOS (o `useAppShell` de lá), para um app de fora
// ter o menu igual ao de dentro. Os números vêm do `app-sdk` 0.4.0 (`src/casca.js` de lá);
// o kit não importa o SDK (só `vue` e arquivo dele), então guarda uma cópia, e o
// `test/casca.spec.js` reprova quando ela se afasta.
//
// No desktop o menu tem três estados que a pessoa escolhe: `aberto` (largura ajustável),
// `trilho` (64px, só ícones) e `escondido` (0, sem divisor). Fica compacto (cabeçalho e
// gaveta) quando o sistema diz celular (`sistema.tela.modo()`, que o app passa por prop) ou
// quando a raiz da casca tem menos de 560px. Quando o conteúdo ficaria com menos de 480 ao
// lado do menu aberto, o menu vira trilho sozinho, sem gravar: alargar a janela devolve o
// que a pessoa escolheu.
//
// Persistência pelo adaptador `guardar: { ler, gravar }`, que o app liga ao
// `sistema.armazenamento` na chave `casca`, em JSON `{ "modo", "largura" }`. A largura só é
// gravada ao soltar o divisor, nunca a cada pixel.

import { computed, defineComponent, provide, ref, watch } from 'vue'

export const MODOS_DA_CASCA = Object.freeze(['aberto', 'trilho', 'escondido'])
export const LARGURA_DO_TRILHO = 64
export const CASCA_COMPACTA_ABAIXO = 560
export const CONTEUDO_MINIMO_DA_CASCA = 480
export const PASSO_DO_DIVISOR = 16
export const CHAVE_DA_CASCA = 'casca'

/**
 * @param {{
 *   celular: () => boolean,
 *   larguraDaRaiz: import('vue').Ref<number>,
 *   limites?: [number, number],
 *   larguraPadrao?: number,
 *   modoPadrao?: string,
 *   guardar?: { ler: (chave: string) => string | null, gravar: (chave: string, valor: string) => unknown } | null,
 *   rtl?: () => boolean,
 * }} opcoes
 */
export function useCasca({
  celular,
  larguraDaRaiz,
  limites = [200, 320],
  larguraPadrao = 240,
  modoPadrao = 'aberto',
  guardar = null,
  rtl = () => false,
}) {
  const [minimo, maximo] = limites
  const prender = (n) => Math.min(maximo, Math.max(minimo, Math.round(n)))

  let guardado = {}
  try {
    guardado = JSON.parse(guardar?.ler(CHAVE_DA_CASCA) ?? '{}') ?? {}
  } catch {
    guardado = {}
  }
  const modoEscolhido = ref(
    MODOS_DA_CASCA.includes(guardado.modo)
      ? guardado.modo
      : MODOS_DA_CASCA.includes(modoPadrao)
        ? modoPadrao
        : 'aberto',
  )
  const largura = ref(
    prender(
      typeof guardado.largura === 'number' &&
        Number.isFinite(guardado.largura) &&
        guardado.largura > 0
        ? guardado.largura
        : larguraPadrao,
    ),
  )
  const gravar = () => {
    try {
      guardar?.gravar(
        CHAVE_DA_CASCA,
        JSON.stringify({ modo: modoEscolhido.value, largura: largura.value }),
      )
    } catch {
      // Armazenamento cheio ou recusado: a casca continua, só não lembra amanhã.
    }
  }

  const raiz = computed(() => larguraDaRaiz.value || 0)
  const compacto = computed(
    () => Boolean(celular()) || (raiz.value > 0 && raiz.value < CASCA_COMPACTA_ABAIXO),
  )

  // A pessoa pediu "Expandir" numa janela que dava trilho automático: vale até a janela mudar.
  const abertoNaMarra = ref(false)
  watch(raiz, () => {
    abertoNaMarra.value = false
  })
  const trilhoAutomatico = computed(
    () =>
      !abertoNaMarra.value &&
      modoEscolhido.value === 'aberto' &&
      raiz.value > 0 &&
      raiz.value - largura.value < CONTEUDO_MINIMO_DA_CASCA,
  )

  const modo = computed(() => {
    if (compacto.value) return 'compacto'
    if (trilhoAutomatico.value) return 'trilho'
    return modoEscolhido.value
  })
  const larguraDoMenu = computed(() => {
    if (modo.value === 'aberto') return largura.value
    if (modo.value === 'trilho') return LARGURA_DO_TRILHO
    return 0
  })

  const gaveta = ref(false)
  watch(compacto, (sim) => {
    if (!sim) gaveta.value = false
  })
  const menuVisivel = computed(() => (compacto.value ? gaveta.value : modo.value !== 'escondido'))

  const escolher = (novo) => {
    abertoNaMarra.value = false
    modoEscolhido.value = novo
    gravar()
  }
  const recolher = () => escolher('trilho')
  const expandir = () => {
    modoEscolhido.value = 'aberto'
    // O trilho era automático: abrir de novo pede espaço, então a largura cai até o que
    // deixa o conteúdo respirar (ou até o mínimo), e a escolha vence o automático.
    if (raiz.value > 0 && raiz.value - largura.value < CONTEUDO_MINIMO_DA_CASCA) {
      largura.value = prender(raiz.value - CONTEUDO_MINIMO_DA_CASCA)
      abertoNaMarra.value = true
    }
    gravar()
  }
  const alternar = () => {
    if (compacto.value) {
      gaveta.value = !gaveta.value
      return
    }
    if (modo.value === 'escondido') expandir()
    else escolher('escondido')
  }
  const abrirGaveta = () => (gaveta.value = true)
  const fecharGaveta = () => (gaveta.value = false)
  const aoNavegar = () => {
    if (compacto.value) gaveta.value = false
  }

  const definirLargura = (n) => {
    largura.value = prender(n)
  }
  const soltarDivisor = () => gravar()
  const teclaDoDivisor = (e) => {
    const passos = { ArrowLeft: -PASSO_DO_DIVISOR, ArrowRight: PASSO_DO_DIVISOR }
    if (e.key in passos) definirLargura(largura.value + (rtl() ? -passos[e.key] : passos[e.key]))
    else if (e.key === 'Home') definirLargura(minimo)
    else if (e.key === 'End') definirLargura(maximo)
    else return
    e.preventDefault()
    gravar()
  }

  return {
    modo,
    modoEscolhido,
    compacto,
    largura,
    larguraDoMenu,
    limites: [minimo, maximo],
    gaveta,
    menuVisivel,
    recolher,
    expandir,
    alternar,
    abrirGaveta,
    fecharGaveta,
    aoNavegar,
    definirLargura,
    soltarDivisor,
    teclaDoDivisor,
  }
}

/**
 * Um pedaço da casca que diz aos itens onde eles estão: no menu do desktop (`trilho` ou
 * não) ou na gaveta do celular. Os itens e as seções leem por `inject`, e o app não passa
 * nada a eles.
 */
export const RegiaoDaCasca = defineComponent({
  name: 'RegiaoDaCasca',
  props: {
    trilho: { type: Boolean, default: false },
    gaveta: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    provide('rui-casca-local', {
      trilho: computed(() => props.trilho),
      gaveta: props.gaveta,
    })
    return () => slots.default?.()
  },
})
