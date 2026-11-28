// A vitrine do kit no `yarn dev`: cada componente nos estados que importam, sobre um fundo
// parecido com o do RoqueOS. `?dir=rtl` mostra o árabe (o interruptor anda para o outro
// lado), e `?tema=claro` (ou `oceano`, `ambar`, `grafite`) liga o tema do RoqueOS no `:root`, como o
// sistema faz (`temas.scss`). `?celular=1` põe a casca da vitrine em modo celular. É por aqui que quem contribui vê o que mudou antes de abrir o PR.
import { createApp } from 'vue'
import Vitrine from './Vitrine.vue'
import { TEMAS, variaveisDoTema } from '../node_modules/@roqueos-apps/app-sdk/src/host/temas.js'
import { variaveisDoAccent } from '../node_modules/@roqueos-apps/app-sdk/src/host/accent.js'

if (new URLSearchParams(location.search).get('dir') === 'rtl') {
  document.documentElement.dir = 'rtl'
  document.documentElement.lang = 'ar-AR'
}
// O tema vem da fotografia que o app-sdk guarda para a janela falsa do `yarn dev` (os cinco
// temas do RoqueOS, com todas as variáveis do contrato), e o accent da janela vem da cor das
// Notas, como a janela do RoqueOS publica: `?tema=claro`, `?tema=oceano`...
const tema = new URLSearchParams(location.search).get('tema') ?? 'padrao'
const valores = {
  ...variaveisDoTema(TEMAS.includes(tema) ? tema : 'padrao'),
  ...variaveisDoAccent('#f59e0b', { claro: tema === 'claro' }),
}
for (const [nome, valor] of Object.entries(valores))
  document.documentElement.style.setProperty(nome, valor)
document.documentElement.dataset.rosTema = tema
document.documentElement.dataset.tema = tema
createApp(Vitrine).mount('#vitrine')
