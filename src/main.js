import './style.css'
import { fetchLatestRelease } from './releases.js'

if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      observer.unobserve(entry.target)
      entry.target.classList.replace('pending', 'revealed')
    }
  })

  document.querySelectorAll('.drawing, .feature-card, .showcase, .download-card, .support-card').forEach(element => {
    element.classList.add('pending')
    observer.observe(element)
  })
}

const tabs = [...document.querySelectorAll('[role="tab"]')]

function selectTab(selectedTab) {
  for (const tab of tabs) {
    const selected = tab === selectedTab
    tab.setAttribute('aria-selected', String(selected))
    tab.tabIndex = selected ? 0 : -1
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected
  }
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab))
  tab.addEventListener('keydown', (event) => {
    const targets = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }
    const next = tabs[targets[event.key]]
    if (!next) return
    event.preventDefault()
    selectTab(next)
    next.focus()
  })
})

const releaseMessage = document.getElementById('release-message')
const releaseVersion = document.getElementById('release-version')
const retry = document.getElementById('release-retry')
const windowsDownloads = document.getElementById('windows-downloads')
const linuxDownloads = document.getElementById('linux-downloads')

function renderDownloads(container, assets, style = 'button-secondary') {
  const links = assets.map(({ url, label }) => {
    const link = document.createElement('a')
    link.href = url
    link.className = `button ${style}`
    link.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-download"/></svg>'
    link.append(`Baixar ${label}`)
    return link
  })
  container.replaceChildren(...links)
  container.hidden = links.length === 0
}

function renderLinuxDownloads(assets) {
  const portable = assets.filter(asset => asset.portable)
  const packages = assets.filter(asset => !asset.portable)
  const hasAppImage = portable.length > 0
  const alternatives = document.getElementById('linux-packages')
  const description = document.getElementById('linux-description')
  const debDescription = 'Para Debian, Ubuntu e Linux Mint'

  linuxDownloads.hidden = assets.length === 0
  if (linuxDownloads.hidden) return

  description.textContent = hasAppImage
    ? 'Execute o Scalar sem instalar com a versão portátil AppImage.'
    : debDescription + '.'
  document.getElementById('linux-tip').hidden = !hasAppImage
  renderDownloads(document.getElementById('linux-primary'), hasAppImage ? portable : packages, 'button-linux')
  renderDownloads(alternatives, hasAppImage ? packages : [])
  if (!alternatives.hidden) {
    const note = document.createElement('span')
    note.textContent = debDescription
    alternatives.append(note)
  }
}

async function loadDownloads() {
  releaseMessage.textContent = 'Consultando a versão mais recente…'
  releaseMessage.hidden = false
  retry.hidden = true

  try {
    const { version, downloads } = await fetchLatestRelease()
    const linux = downloads.filter(({ platform }) => platform === 'linux')
    renderLinuxDownloads(linux)
    renderDownloads(windowsDownloads, downloads.filter(({ platform }) => platform === 'windows'))
    releaseVersion.textContent = `Versão mais recente dos downloads diretos · ${version}`
    releaseVersion.hidden = downloads.length === 0
    releaseMessage.hidden = linux.length > 0
    releaseMessage.textContent = linux.length === 0 ? 'A versão mais recente ainda não tem pacote para Linux.' : 'Downloads para Linux disponíveis.'
  } catch {
    releaseMessage.textContent = 'A consulta aos downloads diretos está indisponível no momento.'
    retry.hidden = false
  }
}

retry.addEventListener('click', loadDownloads)
loadDownloads()

// Código público de contribuição, igual ao exibido no aplicativo.
const pixPayload = '00020126580014br.gov.bcb.pix01366616c0e2-79f6-44c5-b067-0b8003f44aa65204000053039865802BR5925JEFERSON LEITE DA COSTA N6004SUME62070503***63048096'
const copyFeedback = document.getElementById('copy-feedback')
const manualPix = document.getElementById('manual-pix')
const pixField = document.getElementById('pix-payload')
const copyPix = document.getElementById('copy-pix')
copyPix.hidden = false

copyPix.addEventListener('click', async () => {
  copyFeedback.hidden = false
  try {
    await navigator.clipboard.writeText(pixPayload)
    copyFeedback.textContent = 'Código Pix copiado.'
    manualPix.hidden = true
  } catch {
    pixField.value = pixPayload
    manualPix.hidden = false
    pixField.focus()
    pixField.select()
    copyFeedback.textContent = 'O código Pix está selecionado para copiar.'
  }
})
