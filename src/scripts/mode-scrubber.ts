const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

for (const scrubber of document.querySelectorAll<HTMLElement>('[data-mode-scrubber]')) {
  const setPosition = (percentage: number) => {
    const clamped = clamp(percentage, 0, 100)
    scrubber.style.setProperty('--mode-scrubber-position', `${clamped}%`)
    scrubber.setAttribute('aria-valuenow', String(Math.round(clamped)))
  }

  const setFromClientX = (clientX: number) => {
    const rect = scrubber.getBoundingClientRect()
    setPosition(((clientX - rect.left) / rect.width) * 100)
  }

  let dragging = false

  scrubber.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' && !dragging) return
    setFromClientX(event.clientX)
  })

  scrubber.addEventListener('pointerdown', (event) => {
    dragging = true
    scrubber.setPointerCapture(event.pointerId)
    setFromClientX(event.clientX)
  })

  const endDrag = (event: PointerEvent) => {
    dragging = false
    if (scrubber.hasPointerCapture(event.pointerId)) {
      scrubber.releasePointerCapture(event.pointerId)
    }
  }

  scrubber.addEventListener('pointerup', endDrag)
  scrubber.addEventListener('pointercancel', endDrag)

  scrubber.addEventListener('keydown', (event) => {
    const current = Number.parseFloat(scrubber.style.getPropertyValue('--mode-scrubber-position')) || 50
    if (event.key === 'ArrowLeft') setPosition(current - 5)
    else if (event.key === 'ArrowRight') setPosition(current + 5)
    else if (event.key === 'Home') setPosition(0)
    else if (event.key === 'End') setPosition(100)
    else return
    event.preventDefault()
  })
}
