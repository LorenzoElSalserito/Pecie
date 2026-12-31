/** What the Linux packages carry besides the app: the menu entry, the software centre card and the icons. */

import fs from 'node:fs'
import path from 'node:path'
import { packageName, paths, readJson, repoRoot } from './lib/release-meta.mjs'

export const HOMEPAGE = 'https://github.com/LorenzoElSalserito/Pecie'
export const APP_ID = 'io.github.lorenzoelsalserito.Pecie'
export const DESKTOP_FILE = `${packageName}.desktop`
export const ICON_SIZES = [16, 24, 32, 48, 64, 128, 256, 512]
const RELEASES = 10

const texts = Object.entries(readJson(path.join(repoRoot, 'scripts/linux/appstream-texts.json')))
const xml = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const inLanguage = (code) => (code === 'en' ? '' : ` xml:lang="${code}"`)

export const iconFile = (size) => path.join(repoRoot, 'apps/desktop/src/renderer/src/asset/linux-icons', `${size}x${size}.png`)

export function desktopEntry() {
  return [
    '[Desktop Entry]',
    'Type=Application',
    'Name=Pecie',
    ...texts.map(([code, { summary }]) => `Comment${code === 'en' ? '' : `[${code}]`}=${summary}`),
    `Exec=${packageName} %U`,
    `Icon=${packageName}`,
    'Terminal=false',
    'StartupNotify=true',
    // The window takes its class from the name the app gives itself.
    `StartupWMClass=${packageName}`,
    'Categories=Office;WordProcessor;',
    ''
  ].join('\n')
}

export function metainfo(releases = readJson(paths.releaseHistory).releases) {
  const { license, author } = readJson(paths.desktopPackage)
  const recent = releases
    .slice(0, RELEASES)
    .map(({ version, date }) => `    <release version="${version}" date="${new Date(date).toISOString().slice(0, 10)}"/>`)
  return `<?xml version="1.0" encoding="UTF-8"?>
<component type="desktop-application">
  <id>${APP_ID}</id>
  <metadata_license>CC0-1.0</metadata_license>
  <project_license>${license}</project_license>
  <name>Pecie</name>
${texts.map(([code, { summary }]) => `  <summary${inLanguage(code)}>${xml(summary)}</summary>`).join('\n')}
  <developer id="io.github.lorenzoelsalserito">
    <name>${xml(author)}</name>
  </developer>
  <description>
${texts.map(([code, { description }]) => `    <p${inLanguage(code)}>${xml(description)}</p>`).join('\n')}
  </description>
  <launchable type="desktop-id">${DESKTOP_FILE}</launchable>
  <icon type="stock">${packageName}</icon>
  <categories>
    <category>Office</category>
    <category>WordProcessor</category>
  </categories>
  <url type="homepage">${HOMEPAGE}</url>
  <url type="bugtracker">${HOMEPAGE}/issues</url>
  <content_rating type="oars-1.1"/>
  <releases>
${recent.join('\n')}
  </releases>
</component>
`
}

/** Writes the card and the icons under `prefix`, the /usr of a package. */
export function installLinuxFiles(prefix) {
  const card = path.join(prefix, 'share/metainfo', `${APP_ID}.metainfo.xml`)
  fs.mkdirSync(path.dirname(card), { recursive: true })
  fs.writeFileSync(card, metainfo())
  for (const size of ICON_SIZES) {
    const icon = path.join(prefix, `share/icons/hicolor/${size}x${size}/apps/${packageName}.png`)
    fs.mkdirSync(path.dirname(icon), { recursive: true })
    fs.copyFileSync(iconFile(size), icon)
  }
}
