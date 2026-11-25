interface ConfidenceScaleProps {
  name: string;
  value: number | null;
  onChange: (value: number) => void;
}

export function ConfidenceScale({ name, value, onChange }: ConfidenceScaleProps) {
  return (
    <>
      <div className="scale">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="scale-option">
            <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} />
            <span>{n}</span>
          </label>
        ))}
      </div>
      <div className="scale-ends" aria-hidden="true">
        <span>Not confident</span>
        <span>Very confident</span>
      </div>
    </>
  );
}
