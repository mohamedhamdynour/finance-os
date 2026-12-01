import type { ReactNode, ChangeEvent } from 'react'
import { X, Loader2 } from 'lucide-react'

export function Input({
  label, value, onChange, type = 'text', required, step, min, placeholder,
}: {
  label: string; value: string; onChange: (v: string) => void
  type?: string; required?: boolean; step?: string; min?: string; placeholder?: string
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <input
        type={type} value={value} onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        required={required} step={step} min={min} placeholder={placeholder}
        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white"
      />
    </div>
  )
}

export function SelectInput({
  label, value, onChange, options,
}: {
  label: string; value: string; onChange: (v: string) => void
  options: { v: string; l: string }[]
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <select
        value={value} onChange={(e: ChangeEvent<HTMLSelectElement>) => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
      >
        {options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
    </div>
  )
}

export function Textarea({
  label, value, onChange, rows = 2, placeholder,
}: {
  label: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <textarea
        value={value} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value)}
        rows={rows} placeholder={placeholder}
        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"
      />
    </div>
  )
}

export function Modal({
  title, onClose, children, footer, maxWidth = 'max-w-lg',
}: {
  title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; maxWidth?: string
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" onClick={onClose}>
      <div className={`bg-white rounded-2xl shadow-2xl w-full ${maxWidth} max-h-[90vh] overflow-auto`} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white z-10">
          <h3 className="font-bold text-slate-900">{title}</h3>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function FormActions({
  onCancel, saving, submitLabel = 'حفظ', submitDisabled,
}: {
  onCancel: () => void; saving: boolean; submitLabel?: string; submitDisabled?: boolean
}) {
  return (
    <div className="p-5 border-t border-slate-100 flex justify-end gap-2 sticky bottom-0 bg-white">
      <button type="button" onClick={onCancel} className="px-4 py-2 rounded-xl text-sm bg-slate-100 text-slate-700">
        إلغاء
      </button>
      <button
        type="submit" disabled={saving || submitDisabled}
        className="px-4 py-2 rounded-xl text-sm bg-blue-600 text-white font-medium flex items-center gap-2 disabled:opacity-50"
      >
        {saving && <Loader2 className="w-4 h-4 animate-spin" />} {submitLabel}
      </button>
    </div>
  )
}
