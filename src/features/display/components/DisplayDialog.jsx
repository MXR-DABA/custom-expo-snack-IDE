import { useEffect, useRef } from 'react'
import { DEFAULTS, OPTIONS, SIZES } from '../utils/options'
import { changeDisplay, useDisplay } from '../utils/store'

const FONTS = {
  standard: 'var(--style-font, "Geist Variable")',
  atkinson: 'Atkinson Hyperlegible',
  lexend: 'Lexend Variable',
  dyslexic: 'OpenDyslexic',
}

function Choices({ title, name, value, fonts }) {
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {Object.entries(OPTIONS[name]).map(([option, text]) => (
          <label
            key={option}
            style={fonts && { fontFamily: fonts[option] }}
            className="flex min-h-11 flex-auto cursor-pointer items-center justify-center rounded-field border-2 border-muted px-3 py-2 text-center has-checked:border-primary has-checked:bg-tint has-checked:font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
          >
            <input type="radio" className="sr-only" name={name} checked={value === option} onChange={() => changeDisplay({ [name]: option })} />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default function DisplayDialog({ onClose }) {
  const dialog = useRef(null)
  const { size, style, mode, color, font } = useDisplay()

  useEffect(() => {
    dialog.current.showModal()
  }, [])

  return (
    <dialog ref={dialog} className="modal" aria-label="Display" onClose={onClose}>
      {/* The width is in pixels, so the slider holds still while the text grows. */}
      <div className="modal-box flex w-[min(92vw,640px)] max-w-none flex-col gap-6 p-[24px]">
        <h2 className="text-2xl font-bold">Display</h2>

        <div>
          <label htmlFor="text-size" className="font-bold">Text size: {size}%</label>
          <div className="mt-2 flex items-center gap-[14px]">
            <span aria-hidden="true" className="text-[15px] font-bold">A</span>
            <input
              id="text-size"
              type="range"
              className="range range-primary h-[24px] w-full"
              {...SIZES}
              value={size}
              aria-valuetext={`${size}%`}
              onChange={(event) => changeDisplay({ size: Number(event.target.value) })}
            />
            <span aria-hidden="true" className="text-[30px] leading-none font-bold">A</span>
          </div>
        </div>

        <Choices title="Style" name="style" value={style} />
        <Choices title="Light or dark" name="mode" value={mode} />
        <Choices title="Color" name="color" value={color} />
        <Choices title="Font" name="font" value={font} fonts={FONTS} />

        <form method="dialog" className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={() => changeDisplay(DEFAULTS)}>Reset</button>
          <button className="btn btn-primary">Done</button>
        </form>
      </div>
    </dialog>
  )
}