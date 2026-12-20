import { mount } from './ui.js'

const loading = document.getElementById('loading')
const stage = document.getElementById('stage')

function fail(error) {
  console.error(error)
  loading.hidden = false
  loading.classList.add('is-error')
  const text = loading.querySelector('p')
  if (text) text.textContent = 'The paper world did not start.'
  const detail = loading.querySelector('small')
  if (detail) detail.textContent = error?.message ? String(error.message) : String(error)
}

// Let the loading line paint before the example builds its prints.
setTimeout(() => {
  import('./scene.js')
    .then(({ H }) => {
      loading.hidden = true
      stage.hidden = false
      mount(H)
      document.body.dataset.ready = '1'
    })
    .catch(fail)
}, 40)
