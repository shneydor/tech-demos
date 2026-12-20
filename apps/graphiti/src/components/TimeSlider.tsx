import { episodes } from '@/data/story.ts'
import { asOfPhrase, formatDay, isNow } from '@/lib/format.ts'
import { sliderToTime, timeToSlider, type TimelineStop } from '@/lib/temporal.ts'
import { Button } from '@/components/ui/button.tsx'
import { Card, CardContent } from '@/components/ui/card.tsx'

interface TimeSliderProps {
  asOf: number
  stops: TimelineStop[]
  onChange: (ms: number) => void
}

export function TimeSlider({ asOf, stops, onChange }: TimeSliderProps) {
  const value = timeToSlider(asOf, stops)
  const nowStop = stops[stops.length - 1]

  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">Event time</p>
            <p className="font-serif text-2xl leading-none" data-testid="slider-date">
              {isNow(asOf) ? 'Now' : formatDay(asOf)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{asOfPhrase(asOf)}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => nowStop && onChange(nowStop.ms)}
          >
            As of now
          </Button>
        </div>
        <label className="flex flex-col gap-2">
          <span className="sr-only">What was true on this date</span>
          <input
            type="range"
            min={0}
            max={1000}
            step={1}
            value={value}
            aria-valuetext={isNow(asOf) ? 'Now, 30 Nov 2026' : formatDay(asOf)}
            onChange={(event) => onChange(sliderToTime(Number(event.target.value), stops))}
            className="timeline-range w-full"
          />
          <span className="relative h-8 text-[10px] text-muted-foreground">
            {episodes.map((episode, index) => {
              const left = (index / (stops.length - 1)) * 100
              return (
                <button
                  key={episode.uuid}
                  type="button"
                  className="absolute max-w-16 -translate-x-1/2 truncate text-left hover:text-foreground focus-visible:text-foreground focus-visible:outline-none"
                  style={{ left: `${left}%` }}
                  onClick={() => onChange(Date.parse(episode.valid_at))}
                >
                  {formatDay(Date.parse(episode.valid_at)).replace(/ \d{4}$/, '')}
                </button>
              )
            })}
            <button
              type="button"
              className="absolute right-0 hover:text-foreground focus-visible:outline-none"
              onClick={() => nowStop && onChange(nowStop.ms)}
            >
              Now
            </button>
          </span>
        </label>
        <p className="text-xs text-muted-foreground">
          End dates show up only after the note that taught them. Dragging pauses the story.
        </p>
      </CardContent>
    </Card>
  )
}
