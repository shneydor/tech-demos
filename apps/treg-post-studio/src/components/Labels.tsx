export function SampleLabel() {
  return <span className="sample-label">Sample data</span>
}

export function VariationTag({ id, letter }: { id: string; letter: string }) {
  return (
    <span className="tag" data-v={id} aria-hidden="true">
      {letter}
    </span>
  )
}
