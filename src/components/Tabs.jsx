// A row of choices where one is always picked. options is { value: 'What it says' }.
export default function Tabs({ options, value, onChange }) {
    return (
      <div className="flex flex-wrap gap-1 rounded-field bg-base-200 p-1">
        {Object.entries(options).map(([option, text]) => (
          <button
            key={option}
            className={`min-h-9 flex-auto cursor-pointer rounded-md border px-2 text-sm whitespace-nowrap ${
              option === value ? 'border-muted bg-base-100 font-semibold' : 'border-transparent text-muted hover:text-base-content'
            }`}
            aria-pressed={option === value}
            onClick={() => onChange(option)}
          >
            {text}
          </button>
        ))}
      </div>
    )
  }