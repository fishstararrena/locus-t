import pc from 'picocolors'
import type { ThinkingStage } from '../repo/types.js'

const SPINNER = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏']

const STATUS_WORDS = [
  'Thinking',
  'Crafting',
  'Generating',
  'Weaving',
  'Composing',
  'Pondering',
  'Brewing',
  'Conjuring',
  'Dreaming',
  'Assembling',
]

function formatElapsed(ms: number): string {
  const total = Math.max(0, ms)
  const sec = Math.floor(total / 1000)
  const tenth = Math.floor((total % 1000) / 100)
  const mm = String(Math.floor(sec / 60)).padStart(2, '0')
  const ss = String(sec % 60).padStart(2, '0')
  return `${mm}:${ss}.${tenth}`
}

export class ThinkingStatus {
  private stage: ThinkingStage = 'Generating response'
  private startedAt = Date.now()
  private interval: ReturnType<typeof setInterval> | null = null
  private wordTimer: ReturnType<typeof setInterval> | null = null
  private frame = 0
  private wordIndex = 0
  private cycling = false
  private enabled = !!process.stderr.isTTY

  start(initialStage: ThinkingStage): void {
    this.stage = initialStage
    this.startedAt = Date.now()
    this.wordIndex = 0
    this.cycling = initialStage === 'Generating response'
    if (!this.enabled) {
      process.stderr.write(pc.dim(`  ${this.displayText}\n`))
      return
    }
    this.render()
    this.interval = setInterval(() => {
      this.frame = (this.frame + 1) % SPINNER.length
      this.render()
    }, 80)
    if (this.cycling) this.startWordCycle()
  }

  update(stage: ThinkingStage): void {
    const wasCycling = this.cycling
    this.stage = stage
    this.cycling = stage === 'Generating response'
    if (this.cycling && !wasCycling) {
      this.wordIndex = 0
      this.startWordCycle()
    } else if (!this.cycling && wasCycling) {
      this.stopWordCycle()
    }
    if (!this.enabled) {
      process.stderr.write(pc.dim(`  ${this.displayText}\n`))
      return
    }
    this.render()
  }

  stop(): void {
    if (this.interval) { clearInterval(this.interval); this.interval = null }
    this.stopWordCycle()
    if (this.enabled) process.stderr.write('\x1b[2K\r')
  }

  private get displayText(): string {
    return this.cycling ? STATUS_WORDS[this.wordIndex] : this.stage
  }

  private startWordCycle(): void {
    this.stopWordCycle()
    this.wordTimer = setInterval(() => {
      this.wordIndex = (this.wordIndex + 1) % STATUS_WORDS.length
    }, 2500)
  }

  private stopWordCycle(): void {
    if (this.wordTimer) { clearInterval(this.wordTimer); this.wordTimer = null }
  }

  private render(): void {
    const elapsed = formatElapsed(Date.now() - this.startedAt)
    const spin = pc.cyan(SPINNER[this.frame])
    process.stderr.write(`\r  ${spin} ${pc.dim(this.displayText)}  ${pc.dim(elapsed)}\x1b[K`)
  }
}
