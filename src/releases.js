const repository = 'https://github.com/jefersonapps/scalar'
const releaseEndpoint = 'https://api.github.com/repos/jefersonapps/scalar/releases/latest'

function describeAsset(name) {
  const architecture = /(?:aarch64|arm64)/i.test(name)
    ? 'ARM64'
    : /(?:x86_64|amd64|win64|x64)/i.test(name) ? 'x64' : ''
  const formats = [
    { pattern: /\.appimage$/i, label: 'AppImage', platform: 'linux', portable: true },
    { pattern: /\.deb$/i, label: 'pacote .deb', platform: 'linux' },
    { pattern: /\.(exe|msi)$/i, label: 'Instalador', platform: 'windows' },
    { pattern: /(?:win(?:dows)?)[\w.-]*\.zip$/i, label: 'Arquivo .zip', platform: 'windows' },
  ]
  const format = formats.find(({ pattern }) => pattern.test(name))

  if (format) {
    return {
      label: [format.label, architecture].filter(Boolean).join(' · '),
      portable: format.portable,
      platform: format.platform,
      order: formats.indexOf(format),
    }
  }
}

export async function fetchLatestRelease() {
  const response = await fetch(releaseEndpoint, {
    cache: 'no-cache',
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw new Error('Falha ao consultar a versão mais recente.')

  const release = await response.json()
  if (typeof release.tag_name !== 'string' || !release.tag_name || !Array.isArray(release.assets)) {
    throw new Error('A resposta da release veio incompleta.')
  }

  const downloadPrefix = `${repository}/releases/download/${encodeURIComponent(release.tag_name)}/`
  const downloads = release.assets.flatMap((asset) => {
    const url = asset?.browser_download_url
    if (typeof url !== 'string' || !url.startsWith(downloadPrefix) || typeof asset.name !== 'string') return []
    const format = describeAsset(asset.name)
    return format ? [{ ...format, url }] : []
  }).sort((first, second) => first.order - second.order)

  return { version: release.tag_name, downloads }
}
