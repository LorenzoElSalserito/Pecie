// Pecie on a system that never draws the first frame of a hidden window, as behind a locked screen.
const path = require('node:path')
const { app } = require('electron')

app.on('browser-window-created', (_event, window) => {
  const emit = window.emit
  window.emit = (name, ...args) => (name === 'ready-to-show' ? false : emit.call(window, name, ...args))
})
require(path.resolve(__dirname, '../../../../apps/desktop/out/main/index.js'))
