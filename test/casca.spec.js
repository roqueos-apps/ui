// A casca de app do kit (0.8.0): os números iguais aos do SDK, o estado (`useCasca`), o
// contrato de comportamento contra a `RosCasca`, e a gaveta contra o de sobreposição.
import { describe, test, expect, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineComponent, h, nextTick, ref } from 'vue'
import * as sdk from '@roqueos-apps/app-sdk'
import {
  CASCA_COMPACTA_ABAIXO,
  CHAVE_DA_CASCA,
  CONTEUDO_MINIMO_DA_CASCA,
  LARGURA_DO_TRILHO,
  MODOS_DA_CASCA,
  PASSO_DO_DIVISOR,
  useCasca,
} from '../src/casca.js'
import RosCasca from '../src/RosCasca.vue'
import RosGaveta from '../src/RosGaveta.vue'
import RosItemDeNavegacao from '../src/RosItemDeNavegacao.vue'
import RosSecao from '../src/RosSecao.vue'
import { testarCasca, testarSobreposicao } from '../src/comportamento.js'
import { montadorDe } from './montar.js'

const TEXTOS = {
  navegacao: 'Navegação',
  ferramentas: 'Ferramentas',
  menu: 'Menu',
  mostrar: 'Mostrar o menu',
  esconder: 'Esconder o menu',
  recolher: 'Recolher',
  expandir: 'Expandir',
  largura: 'Largura do menu',
  fechar: 'Fechar',
}

describe('os números da casca são os do app-sdk', () => {
  test('a cópia do kit não se afastou do SDK', () => {
    expect({
      modos: [...MODOS_DA_CASCA],
      trilho: LARGURA_DO_TRILHO,
      compacta: CASCA_COMPACTA_ABAIXO,
      conteudo: CONTEUDO_MINIMO_DA_CASCA,
      passo: PASSO_DO_DIVISOR,
      chave: CHAVE_DA_CASCA,
    }).toEqual({
      modos: [...sdk.MODOS_DA_CASCA],
      trilho: sdk.LARGURA_DO_TRILHO,
      compacta: sdk.CASCA_COMPACTA_ABAIXO,
      conteudo: sdk.CONTEUDO_MINIMO_DA_CASCA,
      passo: sdk.PASSO_DO_DIVISOR,
      chave: sdk.CHAVE_DA_CASCA,
    })
  })
})

describe('o estado da casca (useCasca)', () => {
  const guardarEmMemoria = (inicial = null) => {
    const dados = new Map(inicial ? [[CHAVE_DA_CASCA, inicial]] : [])
    return { dados, ler: (k) => dados.get(k) ?? null, gravar: (k, v) => dados.set(k, v) }
  }

  test('lembra o modo e a largura, presos aos limites, e grava na escolha', () => {
    const guardar = guardarEmMemoria(JSON.stringify({ modo: 'trilho', largura: 2000 }))
    const c = useCasca({ celular: () => false, larguraDaRaiz: ref(1200), guardar })
    expect([c.modo.value, c.largura.value]).toEqual(['trilho', 320])
    c.expandir()
    expect(JSON.parse(guardar.dados.get(CHAVE_DA_CASCA))).toEqual({ modo: 'aberto', largura: 320 })
  })

  test('texto quebrado e modo de outra versão voltam ao padrão', () => {
    const c = useCasca({
      celular: () => false,
      larguraDaRaiz: ref(1200),
      guardar: guardarEmMemoria('{"modo":"recolhida"'),
      modoPadrao: 'trilho',
    })
    expect([c.modo.value, c.largura.value]).toEqual(['trilho', 240])
  })

  test('sem espaço para o conteúdo o menu vira trilho sozinho, sem gravar', async () => {
    const raiz = ref(1200)
    const guardar = guardarEmMemoria()
    const c = useCasca({ celular: () => false, larguraDaRaiz: raiz, guardar })
    raiz.value = 240 + CONTEUDO_MINIMO_DA_CASCA - 1
    await nextTick()
    expect(c.modo.value).toBe('trilho')
    expect(guardar.dados.size).toBe(0)
    // Pedir para expandir ali estreita o menu até o conteúdo caber, e a escolha vale.
    c.expandir()
    expect(c.modo.value).toBe('aberto')
    expect(c.largura.value).toBe(raiz.value - CONTEUDO_MINIMO_DA_CASCA)
  })

  test('janela estreita fica compacta, e a gaveta fecha quando ela alarga', async () => {
    const raiz = ref(CASCA_COMPACTA_ABAIXO - 1)
    const c = useCasca({ celular: () => false, larguraDaRaiz: raiz })
    expect(c.compacto.value).toBe(true)
    c.alternar()
    expect(c.gaveta.value).toBe(true)
    raiz.value = 1200
    await nextTick()
    expect([c.compacto.value, c.gaveta.value]).toEqual([false, false])
  })

  test('em RTL a seta para a esquerda alarga o menu', () => {
    const c = useCasca({ celular: () => false, larguraDaRaiz: ref(1200), rtl: () => true })
    const e = { key: 'ArrowLeft', preventDefault() {} }
    c.teclaDoDivisor(e)
    expect(c.largura.value).toBe(240 + PASSO_DO_DIVISOR)
  })
})

function montarCasca({ celular, guardar = null, areaSegura = null } = {}) {
  const casca = ref(null)
  const ativo = ref('todas')
  const Raiz = defineComponent({
    setup() {
      return () =>
        h('div', { class: 'raiz-do-app', style: 'position: relative; width: 1200px' }, [
          h(
            RosCasca,
            {
              ref: casca,
              titulo: 'Notas',
              icone: 'sticky_note_2',
              textos: TEXTOS,
              celular,
              guardar,
              areaSegura,
            },
            {
              menu: () =>
                h(RosSecao, { titulo: 'Notas' }, () => [
                  h(RosItemDeNavegacao, {
                    icone: 'sticky_note_2',
                    rotulo: 'Todas',
                    ativo: ativo.value === 'todas',
                    contagem: 3,
                    onClick: () => (ativo.value = 'todas'),
                  }),
                  h(RosItemDeNavegacao, {
                    icone: 'push_pin',
                    rotulo: 'Fixadas',
                    ativo: ativo.value === 'fixadas',
                    onClick: () => (ativo.value = 'fixadas'),
                  }),
                ]),
              default: () => h('p', 'conteúdo'),
            },
          ),
        ])
    },
  })
  const w = mount(Raiz, { attachTo: document.body })
  return { w, casca, ativo }
}

testarCasca(
  { describe, test, expect },
  {
    nome: 'RosCasca',
    async montar({ celular }) {
      const { w, casca } = montarCasca({ celular })
      await nextTick()
      const el = w.element
      return {
        modo: () => casca.value.modo,
        larguraDoMenu: () => casca.value.larguraDoMenu,
        limites: [200, 320],
        menu: () => el.querySelector('nav.rui-casca__menu'),
        divisor: () => el.querySelector('[role="separator"]'),
        cabecalho: () => el.querySelector('.rui-cabecalho__menu'),
        gavetaAberta: () => casca.value.gaveta,
        alternar: () => casca.value.alternar(),
        recolher: () => casca.value.recolher(),
        expandir: () => casca.value.expandir(),
        desmontar: () => w.unmount(),
      }
    },
  },
)

testarSobreposicao(
  { describe, test, expect },
  { nome: 'RosGaveta', montar: montadorDe(RosGaveta, { titulo: 'Notas', rotuloFechar: 'Fechar' }) },
)

describe('os itens dentro da casca', () => {
  test('no trilho o item mostra só o ícone, com o rótulo para o leitor e a dica', async () => {
    const { w, casca } = montarCasca({ celular: false })
    await nextTick()
    casca.value.recolher()
    await nextTick()
    const item = w.find('.rui-item')
    expect(item.classes()).toContain('rui-item--trilho')
    expect(item.attributes()).toMatchObject({ 'aria-label': 'Todas (3)', title: 'Todas' })
    expect(item.find('.rui-item__rotulo').exists()).toBe(false)
    // A contagem vira um ponto no trilho.
    expect(item.find('.rui-item__ponto').exists()).toBe(true)
    w.unmount()
  })

  test('o ativo leva aria-current, e escolher um item na gaveta fecha a gaveta', async () => {
    const { w, casca, ativo } = montarCasca({ celular: true })
    await nextTick()
    casca.value.abrirGaveta()
    await nextTick()
    const itens = w.findAll('.rui-gaveta .rui-item')
    expect(itens[0].attributes('aria-current')).toBe('page')
    expect(itens[1].classes()).toContain('rui-item--gaveta')
    await itens[1].trigger('click')
    await nextTick()
    expect([ativo.value, casca.value.gaveta]).toEqual(['fixadas', false])
    w.unmount()
  })

  test('recolher grava a escolha no armazenamento do app', async () => {
    const dados = new Map()
    const guardar = { ler: (k) => dados.get(k) ?? null, gravar: (k, v) => dados.set(k, v) }
    const { w, casca } = montarCasca({ celular: false, guardar })
    await nextTick()
    casca.value.recolher()
    expect(JSON.parse(dados.get('casca'))).toEqual({ modo: 'trilho', largura: 240 })
    w.unmount()
  })

  test('a barra do desktop diz se o menu está à mostra e o que ele controla', async () => {
    const { w, casca } = montarCasca({ celular: false })
    await nextTick()
    const alternar = w.find('.rui-casca__barra .rui-botao')
    expect(alternar.attributes()).toMatchObject({
      'aria-expanded': 'true',
      'aria-label': 'Esconder o menu',
    })
    expect(alternar.attributes('aria-controls')).toBe(w.find('nav').attributes('id'))
    casca.value.alternar()
    await nextTick()
    expect(w.find('.rui-casca__barra .rui-botao').attributes('aria-expanded')).toBe('false')
    w.unmount()
  })
})

describe('a casca medida de verdade', () => {
  // O jsdom não tem layout: aqui a largura da raiz é dada pelo teste, como o navegador daria.
  const comLargura = (px) =>
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function () {
      return this.classList?.contains('rui-casca') ? px : 0
    })
  afterEach(() => vi.restoreAllMocks())

  test('janela estreita (menos de 560) é compacta mesmo na mesa', async () => {
    comLargura(500)
    const { w, casca } = montarCasca({ celular: false })
    await nextTick()
    expect(casca.value.modo).toBe('compacto')
    expect(w.find('nav.rui-casca__menu').exists()).toBe(false)
    expect(w.find('.rui-cabecalho__menu').exists()).toBe(true)
    w.unmount()
  })

  test('sem espaço para o conteúdo o menu vira trilho, e o divisor sai sem deixar o arraste preso', async () => {
    comLargura(760)
    const { w, casca } = montarCasca({ celular: false })
    await nextTick()
    expect(casca.value.modo).toBe('aberto')
    const divisor = w.find('[role="separator"]')
    await divisor.trigger('pointerdown', { button: 0, clientX: 240, pointerId: 1 })
    expect(w.find('.rui-casca').classes()).toContain('rui-casca--arrastando')
    // Arrastar para a direita até o conteúdo ficar com menos de 480: vira trilho.
    await divisor.trigger('pointermove', { clientX: 320, pointerId: 1 })
    await nextTick()
    expect(casca.value.modo).toBe('trilho')
    expect(w.find('[role="separator"]').exists()).toBe(false)
    expect(w.find('.rui-casca').classes()).not.toContain('rui-casca--arrastando')
    w.unmount()
  })

  test('o botão direito não começa a redimensionar', async () => {
    comLargura(1200)
    const { w } = montarCasca({ celular: false })
    await nextTick()
    await w.find('[role="separator"]').trigger('pointerdown', { button: 2, clientX: 240 })
    expect(w.find('.rui-casca').classes()).not.toContain('rui-casca--arrastando')
    w.unmount()
  })

  test('recolher leva o foco para o expandir, e o item no trilho diz a contagem', async () => {
    comLargura(1200)
    const { w } = montarCasca({ celular: false })
    await nextTick()
    await w.find('.rui-casca__recolher').trigger('click')
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(w.find('.rui-casca__expandir').element)
    expect(w.find('.rui-item').attributes('aria-label')).toBe('Todas (3)')
    w.unmount()
  })
})

describe('a área segura da gaveta', () => {
  const variaveis = (el) => ({
    topo: el.style.getPropertyValue('--rui-gaveta-topo'),
    base: el.style.getPropertyValue('--rui-gaveta-base'),
  })

  test('a área que o sistema entrega vira o respiro do painel, e o que não é número vira 0', async () => {
    const { w, casca } = montarCasca({
      celular: true,
      areaSegura: { topo: 0, base: 34, inicio: 0, fim: Number.NaN },
    })
    await nextTick()
    casca.value.abrirGaveta()
    await nextTick()
    expect(variaveis(w.find('.rui-gaveta__painel').element)).toEqual({ topo: '0px', base: '34px' })
    w.unmount()
  })

  test('sem a área, o painel não declara nada e fica com o inset do aparelho só na base', async () => {
    const { w, casca } = montarCasca({ celular: true })
    await nextTick()
    casca.value.abrirGaveta()
    await nextTick()
    expect(variaveis(w.find('.rui-gaveta__painel').element)).toEqual({ topo: '', base: '' })
    w.unmount()
  })

  // A janela do app no RoqueOS já começa abaixo da barra de status: o inset do topo cru desce
  // o conteúdo duas vezes (o `jogo-area-segura-do-topo.spec.js` do RoqueOS reprova o kit por isso).
  // O texto da lista aparecia entre os itens da gaveta, com o painel a 84% no claro.
  test('o painel da gaveta é opaco nos dois temas', () => {
    const fonte = readFileSync(resolve('src/RosGaveta.vue'), 'utf8')
    const fundos = [...fonte.matchAll(/rui-gaveta__painel \{[^}]*?background: ([^;]+);/g)].map(
      (m) => m[1],
    )
    expect(fundos).toEqual([
      'rgb(var(--ros-surface-0-rgb, 30, 30, 30))',
      'rgb(var(--ros-surface-1-rgb, 250, 250, 252))',
    ])
  })

  test('nenhum arquivo do kit soma o env(safe-area-inset-top) cru', () => {
    const pasta = resolve('src')
    const crus = readdirSync(pasta).filter((nome) =>
      /env\(\s*safe-area-inset-top/.test(readFileSync(join(pasta, nome), 'utf8')),
    )
    expect(crus).toEqual([])
  })
})

describe('arrastar a gaveta', () => {
  const toque = (el, tipo, x, y = 100) =>
    el.dispatchEvent(
      Object.assign(new Event(tipo, { bubbles: true }), {
        pointerType: 'touch',
        pointerId: 7,
        clientX: x,
        clientY: y,
      }),
    )

  test('de lado além de um terço fecha, mesmo começando em cima de um item', async () => {
    const { w, casca } = montarCasca({ celular: true })
    await nextTick()
    casca.value.abrirGaveta()
    await nextTick()
    const item = w.find('.rui-gaveta .rui-item').element
    toque(item, 'pointerdown', 250)
    toque(item, 'pointermove', 200)
    toque(item, 'pointermove', 100)
    toque(item, 'pointerup', 100)
    await nextTick()
    expect(casca.value.gaveta).toBe(false)
    w.unmount()
  })

  test('para baixo é rolagem, e pouco para o lado volta ao lugar', async () => {
    const { w, casca } = montarCasca({ celular: true })
    await nextTick()
    casca.value.abrirGaveta()
    await nextTick()
    const painel = w.find('.rui-gaveta__painel').element
    toque(painel, 'pointerdown', 250, 100)
    toque(painel, 'pointermove', 245, 300)
    await nextTick()
    // Para baixo a gaveta não se mexe: o gesto é da lista que rola.
    expect(painel.style.transform).toBe('')
    toque(painel, 'pointerup', 245, 300)
    toque(painel, 'pointerdown', 250)
    toque(painel, 'pointermove', 220)
    toque(painel, 'pointerup', 220)
    await nextTick()
    expect(casca.value.gaveta).toBe(true)
    expect(painel.style.transform).toBe('')
    w.unmount()
  })
})
