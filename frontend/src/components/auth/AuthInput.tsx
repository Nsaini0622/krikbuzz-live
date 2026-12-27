
import {
  useId,
  useState,
} from 'react'

import type {
  InputHTMLAttributes,
} from 'react'

import {
  Eye,
  EyeOff,
} from 'lucide-react'

interface Props
  extends InputHTMLAttributes<HTMLInputElement> {
  label: string
}

export default function AuthInput({
  label,
  type = 'text',
  ...props
}: Props) {
  const generatedId = useId()
  const id = props.id ?? generatedId

  const [visible, setVisible] =
    useState(false)

  const isPassword = type === 'password'

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm
          font-medium text-slate-300"
      >
        {label}
      </label>

      <div className="relative">

        <input
          {...props}
          id={id}
          type={
            isPassword && visible
              ? 'text'
              : type
          }
          className={`w-full rounded-xl border
            border-white/10 bg-[#090e14]
            px-4 py-3 text-sm text-white
            placeholder:text-slate-500
            focus:border-emerald-500
            disabled:opacity-60
            ${isPassword ? 'pr-14' : ''}`}
        />

        {isPassword && (
          <button
            type="button"
            aria-label={
              visible
                ? 'Hide password'
                : 'Show password'
            }
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
            className="
  absolute right-1 top-1/2
  -translate-y-1/2
  inline-flex items-center justify-center
  h-11 w-11
  min-h-[44px] min-w-[44px]
  rounded-lg
  text-slate-400
  hover:text-white
  focus-visible:outline-2
  focus-visible:outline-offset-2
  focus-visible:outline-emerald-400
"
          >
            {visible
              ? <EyeOff size={18} />
              : <Eye size={18} />}
          </button>
        )}
      </div>
    </div>
  )
}
