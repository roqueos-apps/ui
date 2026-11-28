// O CONTRATO DE COMPORTAMENTO DE UMA SOBREPOSIÇÃO, executável.
//
// A folha e a confirmação do kit existem ao lado das do RoqueOS (`ROSBottomSheet`,
// `ROSModal`), e as duas famílias precisam se comportar igual para quem usa: quem abre um
// ajuste nas Notas e outro no Finder não pode achar o Esc funcionando num e não no outro.
// Parecer igual se confere olhando; comportar igual, só executando. Este pacote é a
// execução: um conjunto de testes que recebe um jeito de montar a sobreposição e cobra o
// mesmo comportamento de qualquer uma.
//
// Roda no CI do kit contra `RosFolha` e `RosConfirmar`, e no RoqueOS contra os
// componentes dele. O que um lado ainda não cumpre fica escrito no teste do lado dele, e a
// lista só encolhe.
//
//   import { describe, test, expect } from 'vitest'
//   import { testarSobreposicao } from '@roqueos-apps/ui/comportamento'
//   testarSobreposicao({ describe, test, expect }, { nome: 'RosFolha', montar })
//
// `montar()` devolve, com a sobreposição fechada e montada no `document`:
//   quemAbre   o elemento que tinha o foco antes de abrir (o botão que abre)
//   abrir()    abre, como a pessoa abriria (pode ser async)
//   aberta()   se está aberta agora
//   dialogo()  o elemento com role de diálogo, ou null
//   desmontar()

/** Os comportamentos, pelo nome. `pular` de quem ainda não cumpre usa estes nomes. */
export const COMPORTAMENTOS = Object.freeze({
  papel: 'é um diálogo modal para o leitor de tela',
  focoEntra: 'ao abrir, o foco entra nela',
  escFecha: 'o Esc fecha',
  focoVolta: 'ao fechar, o foco volta para quem abriu',
  tabDaVolta: 'o Tab e o Shift+Tab andam por dentro dela e dão a volta',
})

const tecla = (el, key, extra = {}) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra }))

const FOCAVEL =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

/**
 * @param {{ describe: Function, test: Function, expect: Function }} t
 * @param {{
 *   nome: string,
 *   montar: () => Promise<object> | object,
 *   pular?: Partial<Record<keyof typeof COMPORTAMENTOS, string>>,
 *   esperar?: () => Promise<void>,
 * }} alvo `pular` diz, por comportamento, por que aquele lado ainda não cumpre.
 */
export function testarSobreposicao(
  { describe, test, expect },
  { nome, montar, pular = {}, esperar = () => new Promise((r) => setTimeout(r, 0)) },
) {
  const caso = (chave, corpo) => {
    const titulo = COMPORTAMENTOS[chave]
    if (pular[chave]) test.skip(`${titulo} (ainda não: ${pular[chave]})`, corpo)
    else test(titulo, corpo)
  }

  async function aberta() {
    const s = await montar()
    s.quemAbre.focus()
    await s.abrir()
    await esperar()
    await esperar()
    return s
  }

  describe(`comportamento de sobreposição: ${nome}`, () => {
    caso('papel', async () => {
      const s = await aberta()
      const d = s.dialogo()
      expect(d).not.toBeNull()
      expect(['dialog', 'alertdialog']).toContain(d.getAttribute('role'))
      expect(d.getAttribute('aria-modal')).toBe('true')
      s.desmontar()
    })

    caso('focoEntra', async () => {
      const s = await aberta()
      expect(s.dialogo().contains(document.activeElement)).toBe(true)
      s.desmontar()
    })

    caso('escFecha', async () => {
      const s = await aberta()
      tecla(document.activeElement ?? s.dialogo(), 'Escape')
      await esperar()
      await esperar()
      expect(s.aberta()).toBe(false)
      s.desmontar()
    })

    caso('focoVolta', async () => {
      const s = await aberta()
      tecla(document.activeElement ?? s.dialogo(), 'Escape')
      await esperar()
      await esperar()
      expect(document.activeElement).toBe(s.quemAbre)
      s.desmontar()
    })

    // Cada Tab leva ao próximo de dentro, e não só nas pontas: o Safari pula botão no Tab
    // por padrão, e uma sobreposição que deixa o navegador andar no meio perde o foco para
    // fora dela no primeiro botão.
    caso('tabDaVolta', async () => {
      const s = await aberta()
      const d = s.dialogo()
      const lista = [...d.querySelectorAll(FOCAVEL)]
      expect(lista.length).toBeGreaterThan(1)
      lista[0].focus()
      for (let i = 1; i <= lista.length; i++) {
        tecla(document.activeElement, 'Tab')
        expect(document.activeElement).toBe(lista[i % lista.length])
      }
      for (let i = lista.length - 1; i >= 0; i--) {
        tecla(document.activeElement, 'Tab', { shiftKey: true })
        expect(document.activeElement).toBe(lista[i])
      }
      s.desmontar()
    })
  })
}

// O CONTRATO DE COMPORTAMENTO DA CASCA DE APP, executável (0.8.0).
//
// A `RosCasca` do kit e a `ROSAppShell` do RoqueOS são a mesma casca dos dois lados: quem
// recolhe o menu das Notas e o do Finder precisa achar os mesmos três estados, o mesmo divisor
// pelo teclado e a mesma gaveta no celular. Este pacote cobra isso de qualquer uma, por um
// adaptador que cada lado escreve:
//
//   testarCasca({ describe, test, expect }, { nome, montar })
//
// `montar({ celular })` monta a casca numa raiz larga (1200px ou mais) e devolve:
//   modo()            'aberto' | 'trilho' | 'escondido' | 'compacto'
//   larguraDoMenu()   a largura do menu agora, em px
//   limites           [mínimo, máximo] da largura do menu aberto
//   menu()            o elemento do menu do desktop, ou null
//   divisor()         o divisor (role="separator"), ou null
//   cabecalho()       o botão que abre a gaveta no celular, ou null
//   gavetaAberta()    se a gaveta está aberta
//   alternar(), recolher(), expandir()   o que a pessoa faz (podem ser async)
//   desmontar()

/** Os comportamentos da casca, pelo nome. `pular` de quem ainda não cumpre usa estes nomes. */
export const COMPORTAMENTOS_DA_CASCA = Object.freeze({
  tresEstados: 'o menu abre, recolhe num trilho de 64px e esconde',
  escondidoForaDoTab: 'escondido, o menu sai do Tab e do leitor de tela',
  divisorPeloTeclado: 'o divisor anda pelas setas, Home e End, preso aos limites',
  celularViraGaveta: 'no celular não há menu lateral: há o botão que abre a gaveta',
  alternarNoCelular: 'no celular, alternar abre e fecha a gaveta',
})

/**
 * @param {{ describe: Function, test: Function, expect: Function }} t
 * @param {{
 *   nome: string,
 *   montar: (opcoes: { celular: boolean }) => Promise<object> | object,
 *   pular?: Partial<Record<keyof typeof COMPORTAMENTOS_DA_CASCA, string>>,
 *   esperar?: () => Promise<void>,
 * }} alvo
 */
export function testarCasca(
  { describe, test, expect },
  { nome, montar, pular = {}, esperar = () => new Promise((r) => setTimeout(r, 0)) },
) {
  const caso = (chave, corpo) => {
    const titulo = COMPORTAMENTOS_DA_CASCA[chave]
    if (pular[chave]) test.skip(`${titulo} (ainda não: ${pular[chave]})`, corpo)
    else test(titulo, corpo)
  }
  const passo = async (fn) => {
    await fn()
    await esperar()
  }

  describe(`comportamento da casca: ${nome}`, () => {
    caso('tresEstados', async () => {
      const c = await montar({ celular: false })
      await esperar()
      expect(c.modo()).toBe('aberto')
      await passo(c.recolher)
      expect([c.modo(), c.larguraDoMenu()]).toEqual(['trilho', 64])
      await passo(c.expandir)
      expect(c.modo()).toBe('aberto')
      await passo(c.alternar)
      expect([c.modo(), c.larguraDoMenu()]).toEqual(['escondido', 0])
      await passo(c.alternar)
      expect(c.modo()).toBe('aberto')
      c.desmontar()
    })

    caso('escondidoForaDoTab', async () => {
      const c = await montar({ celular: false })
      await esperar()
      expect(c.menu().hasAttribute('inert')).toBe(false)
      await passo(c.alternar)
      expect(c.menu().hasAttribute('inert')).toBe(true)
      expect(c.divisor()).toBeNull()
      c.desmontar()
    })

    caso('divisorPeloTeclado', async () => {
      const c = await montar({ celular: false })
      await esperar()
      const [minimo, maximo] = c.limites
      const tecla = async (key) => {
        c.divisor().dispatchEvent(
          new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
        )
        await esperar()
      }
      const divisor = c.divisor()
      expect(divisor.getAttribute('role')).toBe('separator')
      expect(Number(divisor.getAttribute('aria-valuemin'))).toBe(minimo)
      expect(Number(divisor.getAttribute('aria-valuemax'))).toBe(maximo)
      await tecla('End')
      expect(c.larguraDoMenu()).toBe(maximo)
      await tecla('ArrowRight')
      expect(c.larguraDoMenu()).toBe(maximo)
      await tecla('ArrowLeft')
      expect(c.larguraDoMenu()).toBe(maximo - 16)
      await tecla('Home')
      expect(c.larguraDoMenu()).toBe(minimo)
      expect(Number(c.divisor().getAttribute('aria-valuenow'))).toBe(minimo)
      c.desmontar()
    })

    caso('celularViraGaveta', async () => {
      const c = await montar({ celular: true })
      await esperar()
      expect(c.modo()).toBe('compacto')
      expect(c.menu()).toBeNull()
      expect(c.cabecalho()).not.toBeNull()
      expect(c.gavetaAberta()).toBe(false)
      c.desmontar()
    })

    caso('alternarNoCelular', async () => {
      const c = await montar({ celular: true })
      await esperar()
      await passo(c.alternar)
      expect(c.gavetaAberta()).toBe(true)
      await passo(c.alternar)
      expect(c.gavetaAberta()).toBe(false)
      c.desmontar()
    })
  })
}
