declare module "soundtouchjs" {
  export class SoundTouch {
    tempo: number
    pitchSemitones: number
    stretch: {
      setParameters: (
        rate: number,
        sequenceMs: number,
        seekWindowMs: number,
        overlapMs: number,
      ) => void
    }
  }
  export class SimpleFilter {
    constructor(
      source: {
        extract: (buf: Float32Array, n: number, pos: number) => number
      },
      pipe: SoundTouch,
    )
    extract(buf: Float32Array, n: number): number
  }
}
