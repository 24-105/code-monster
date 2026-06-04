import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import evaImage from './assets/characters/eva-ai.png'
import { attributeText, codemonDesigns } from './gameData'
import {
  generateCodemonLocal,
  loadLocalState,
  processBattleLocal,
  rebuildLocal,
  salvageLocal,
  saveLocalState,
  startBattleLocal,
} from './localFunctions'
import { hasSupabase, supabase } from './supabaseClient'
import type { ActionType, BattleState, CodeItem, Codemon, GameState } from './types'

type View = 'intro' | 'generate' | 'tutorial' | 'list' | 'battle' | 'salvage' | 'rebuild'

const introLines = [
  'むむっ、暗号反応を検出したのじゃ。そこに誰かおるな？',
  '発見したぞ。わらわはAIエヴァ、コア研究担当の博士AIじゃ。',
  'この青い核がシンプルなコアじゃ。おぬしの言葉を書き込むと、機械生命体コドモンが誕生するのじゃ。',
  'まずはプロンプトを打ち込むのじゃ。例えば「雷のドラゴン」や「宇宙最強の猫」でもよいぞ。',
]

type GameContextValue = {
  state: GameState | null
  setState: (state: GameState) => void
  message: string
  setMessage: (message: string) => void
}

const GameContext = createContext<GameContextValue | null>(null)

const useGame = () => {
  const context = useContext(GameContext)
  if (!context) throw new Error('GameContext missing')
  return context
}

const callFunction = async <T,>(name: string, body: Record<string, unknown>): Promise<T> => {
  if (!supabase) throw new Error('Supabase is not configured')
  const { data, error } = await supabase.functions.invoke(name, { body })
  if (error) throw error
  return data as T
}

function GameProvider({ children }: { children: ReactNode }) {
  const [state, updateState] = useState<GameState | null>(null)
  const [message, setMessage] = useState('まずはプロンプトを打ち込むのじゃ。')

  useEffect(() => {
    const boot = async () => {
      if (hasSupabase && supabase) {
        await supabase.auth.signInAnonymously()
      }
      const initialState = loadLocalState()
      updateState(initialState)
      saveLocalState(initialState)
    }
    void boot()
  }, [])

  const setState = (nextState: GameState) => {
    updateState(nextState)
    saveLocalState(nextState)
  }

  const value = useMemo(() => ({ state, setState, message, setMessage }), [message, state])
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

function Header({ view, setView }: { view: View; setView: (view: View) => void }) {
  const { state } = useGame()
  const recommendedView: View = !state?.codemons.length ? 'generate' : 'battle'
  const tabs: { id: View; label: string }[] = [
    { id: 'generate', label: '生成' },
    { id: 'list', label: '一覧' },
    { id: 'battle', label: 'バトル' },
    { id: 'salvage', label: 'サルベージ' },
    { id: 'rebuild', label: 'リビルド' },
  ]

  return (
    <header className="sticky top-0 z-20 border-b border-cyan-300/20 bg-slate-950/90 px-4 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
        <button className="text-left" onClick={() => setView(recommendedView)} type="button">
          <p className="text-xs font-bold text-cyan-200">CODE MONSTER</p>
          <h1 className="text-lg font-black text-white">コドモン</h1>
        </button>
        <div className="text-right text-xs text-cyan-100">
          <p>{state?.player.bit ?? 0} ビット</p>
          <p>シンプルなコア {state?.cores.filter((core) => core.type === 'simple').length ?? 0}</p>
        </div>
      </div>
      <nav className="mx-auto mt-3 grid max-w-5xl grid-cols-5 gap-1">
        {tabs.map((tab) => (
          <button
            className={`rounded-md border px-2 py-2 text-xs font-bold ${
              view === tab.id
                ? 'border-cyan-200 bg-cyan-300 text-slate-950'
                : recommendedView === tab.id
                  ? 'guide-pulse border-pink-300 bg-pink-400/15 text-pink-100'
                : 'border-cyan-300/20 bg-slate-900 text-cyan-100'
            }`}
            key={tab.id}
            onClick={() => setView(tab.id)}
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </header>
  )
}

function CoreDisplay({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? 'core-display core-display-compact' : 'core-display'} aria-label="シンプルなコア">
      <div className="core-ring" />
      <div className="core-orbit core-orbit-one" />
      <div className="core-orbit core-orbit-two" />
    </div>
  )
}

function EvaAvatar({ large = false }: { large?: boolean }) {
  return (
    <img
      alt="AIエヴァ"
      className={large ? 'eva-image eva-image-large' : 'eva-image'}
      src={evaImage}
    />
  )
}

const attributePalette = {
  ボルト: { a: '#67e8f9', b: '#0284c7', c: '#fef08a' },
  ヒート: { a: '#fb7185', b: '#ea580c', c: '#fed7aa' },
  フロスト: { a: '#e0f2fe', b: '#38bdf8', c: '#bae6fd' },
  ブレード: { a: '#bef264', b: '#0f766e', c: '#e2e8f0' },
}

function MachineShape({ design, colors }: { design: number; colors: { a: string; b: string; c: string } }) {
  const stroke = '#e0faff'
  switch (design) {
    case 0:
      return <><rect x="54" y="46" width="58" height="68" rx="14" fill={colors.a} /><path d="M112 57l22-16 3 25 18-5-20 26 3-18-21 6Z" fill={colors.c} /><rect x="24" y="73" width="28" height="32" rx="6" fill={colors.b} /><rect x="112" y="79" width="24" height="36" rx="7" fill={colors.b} /><path d="M72 46l-18-20M98 46l17-20" stroke={stroke} strokeWidth="7" strokeLinecap="round" /></>
    case 1:
      return <><rect x="36" y="52" width="88" height="62" rx="10" fill={colors.a} /><rect x="48" y="34" width="64" height="26" rx="5" fill={colors.c} /><path d="M38 97h84l-12 24H50Z" fill={colors.b} /><path d="M31 74l-17-16M129 74l17-16" stroke={stroke} strokeWidth="8" strokeLinecap="round" /><path d="M64 48l-12-13M96 48l12-13" stroke={colors.b} strokeWidth="6" strokeLinecap="round" /></>
    case 2:
      return <><rect x="40" y="34" width="80" height="92" rx="8" fill={colors.a} /><rect x="50" y="47" width="60" height="28" rx="4" fill="#0f172a" /><path d="M49 87h62M80 35v90" stroke={stroke} strokeWidth="5" /><path d="M32 68l-16-18M128 68l16-18" stroke={colors.b} strokeWidth="8" strokeLinecap="round" /><circle cx="62" cy="60" r="4" fill={colors.c} /><circle cx="98" cy="60" r="4" fill={colors.c} /></>
    case 3:
      return <><rect x="36" y="57" width="88" height="62" rx="18" fill={colors.b} /><path d="M57 57c-6-19 13-22 4-39 20 9 13 25 25 39Z" fill={colors.c} /><rect x="24" y="83" width="20" height="38" rx="5" fill={colors.a} /><rect x="116" y="83" width="20" height="38" rx="5" fill={colors.a} /><path d="M55 126h50" stroke={stroke} strokeWidth="9" strokeLinecap="round" /></>
    case 4:
      return <><circle cx="80" cy="82" r="31" fill={colors.a} /><circle cx="80" cy="82" r="14" fill="#0f172a" /><circle cx="80" cy="82" r="6" fill={colors.c} /><circle cx="27" cy="55" r="18" fill={colors.b} /><circle cx="133" cy="55" r="18" fill={colors.b} /><circle cx="27" cy="109" r="18" fill={colors.b} /><circle cx="133" cy="109" r="18" fill={colors.b} /><path d="M50 68l-12-7M110 68l12-7M50 96l-12 7M110 96l12 7" stroke={stroke} strokeWidth="5" /></>
    case 5:
      return <><rect x="42" y="49" width="76" height="70" rx="14" fill={colors.a} /><rect x="54" y="35" width="52" height="13" rx="4" fill={colors.c} /><rect x="55" y="63" width="50" height="22" rx="5" fill="#0f172a" /><path d="M47 75l-22-18M113 75l22-18" stroke={colors.b} strokeWidth="8" strokeLinecap="round" /><path d="M59 124h42" stroke={stroke} strokeWidth="8" strokeLinecap="round" /></>
    case 6:
      return <><rect x="44" y="34" width="72" height="92" rx="28" fill={colors.a} /><path d="M56 62c18 9 30 9 48 0M56 80c18 9 30 9 48 0M56 98c18 9 30 9 48 0" stroke="#0f172a" strokeWidth="5" /><path d="M31 76c-16 3-22 15-16 31M129 76c16 3 22 15 16 31" stroke={colors.c} strokeWidth="10" strokeLinecap="round" /><circle cx="80" cy="42" r="8" fill={colors.c} /></>
    case 7:
      return <><rect x="48" y="48" width="64" height="60" rx="18" fill={colors.b} /><circle cx="80" cy="78" r="18" fill={colors.a} /><path d="M48 66L20 48M48 78H16M48 90l-28 18M112 66l28-18M112 78h32M112 90l28 18" stroke={stroke} strokeWidth="7" strokeLinecap="round" /><path d="M65 53l-9-16M95 53l9-16" stroke={colors.c} strokeWidth="6" /></>
    case 8:
      return <><rect x="56" y="38" width="48" height="84" rx="13" fill={colors.a} /><rect x="66" y="25" width="28" height="13" rx="3" fill={colors.c} /><path d="M42 68l-24-8M118 68l24-8M42 93l-24 8M118 93l24 8" stroke={colors.b} strokeWidth="8" strokeLinecap="round" /><path d="M67 64h26M67 83h26" stroke="#0f172a" strokeWidth="5" /></>
    case 9:
      return <><path d="M38 69c0-20 16-34 40-34h36v74H78c-24 0-40-17-40-40Z" fill={colors.a} /><rect x="107" y="55" width="28" height="36" rx="5" fill={colors.b} /><circle cx="72" cy="71" r="18" fill="#0f172a" /><path d="M38 81l-22 16M40 57L18 43" stroke={colors.c} strokeWidth="8" strokeLinecap="round" /><path d="M69 37l12-18" stroke={stroke} strokeWidth="6" strokeLinecap="round" /></>
    case 10:
      return <><rect x="43" y="35" width="74" height="92" rx="10" fill={colors.a} /><path d="M58 49h44v31H58Z" fill="#0f172a" /><path d="M64 66l12-9 12 9 12-9" stroke={colors.c} strokeWidth="5" fill="none" /><path d="M42 102l-20 12M118 102l20 12" stroke={colors.b} strokeWidth="8" strokeLinecap="round" /><path d="M56 127h48" stroke={stroke} strokeWidth="8" strokeLinecap="round" /></>
    case 11:
      return <><rect x="53" y="47" width="54" height="67" rx="11" fill={colors.a} /><path d="M52 70L18 42M108 70l34-28M50 88L18 116M110 88l32 28" stroke={colors.c} strokeWidth="9" strokeLinecap="round" /><path d="M62 45l-9-18M98 45l9-18" stroke={stroke} strokeWidth="6" /><path d="M67 82h26" stroke="#0f172a" strokeWidth="5" /></>
    case 12:
      return <><rect x="48" y="35" width="64" height="92" rx="12" fill={colors.b} /><rect x="62" y="23" width="36" height="14" rx="4" fill={colors.c} /><path d="M71 55h18l-13 22h18l-25 32 8-25H62Z" fill={colors.c} /><path d="M43 73l-22-15M117 73l22-15" stroke={stroke} strokeWidth="8" strokeLinecap="round" /></>
    case 13:
      return <><rect x="44" y="50" width="72" height="64" rx="8" fill={colors.b} /><rect x="60" y="28" width="40" height="28" rx="7" fill={colors.a} /><path d="M31 76L13 58M129 76l18-18" stroke={colors.c} strokeWidth="9" strokeLinecap="round" /><circle cx="45" cy="116" r="12" fill="#0f172a" stroke={stroke} strokeWidth="5" /><circle cx="115" cy="116" r="12" fill="#0f172a" stroke={stroke} strokeWidth="5" /><path d="M70 68h20v20H70Z" fill={colors.c} /></>
    case 14:
      return <><rect x="45" y="36" width="70" height="91" rx="16" fill={colors.a} /><path d="M61 45h38v30H61Z" fill="#0f172a" /><path d="M80 82c14 10 16 22 0 33-16-11-14-23 0-33Z" fill={colors.c} /><path d="M42 88H21M119 88h20" stroke={colors.b} strokeWidth="8" strokeLinecap="round" /></>
    case 15:
      return <><circle cx="80" cy="78" r="34" fill={colors.a} /><circle cx="80" cy="78" r="12" fill="#0f172a" /><path d="M80 42c18 14 18 26 0 36M116 78c-14 18-26 18-36 0M80 114c-18-14-18-26 0-36M44 78c14-18 26-18 36 0" fill={colors.c} /><path d="M48 38l-20-15M112 38l20-15" stroke={colors.b} strokeWidth="7" strokeLinecap="round" /></>
    case 16:
      return <><rect x="40" y="43" width="80" height="76" rx="8" fill={colors.b} /><circle cx="80" cy="81" r="26" fill={colors.a} /><path d="M80 51v60M50 81h60" stroke="#0f172a" strokeWidth="6" /><path d="M37 57H18M123 57h19M37 105H18M123 105h19" stroke={colors.c} strokeWidth="7" strokeLinecap="round" /></>
    case 17:
      return <><rect x="43" y="48" width="74" height="74" rx="22" fill={colors.a} /><path d="M62 48c-8-18 14-24 5-39 21 12 11 28 27 39Z" fill={colors.c} /><path d="M58 75h44M58 92h44" stroke="#0f172a" strokeWidth="5" /><path d="M42 85l-24 14M118 85l24 14" stroke={colors.b} strokeWidth="8" strokeLinecap="round" /></>
    case 18:
      return <><rect x="38" y="42" width="84" height="66" rx="10" fill={colors.a} /><path d="M30 108h100l-16 22H46Z" fill={colors.b} /><path d="M49 42l12-18h38l12 18" fill={colors.c} /><circle cx="58" cy="112" r="10" fill="#0f172a" /><circle cx="102" cy="112" r="10" fill="#0f172a" /><path d="M41 75h78" stroke="#0f172a" strokeWidth="6" /></>
    case 19:
      return <><path d="M30 78c18-28 60-42 102-16-14 31-52 55-102 42Z" fill={colors.a} /><path d="M102 62l30-22-6 32 24 12-32 7" fill={colors.c} /><circle cx="69" cy="75" r="7" fill="#0f172a" /><path d="M44 98l-24 20M91 104l9 27" stroke={colors.b} strokeWidth="8" strokeLinecap="round" /></>
    default:
      return <><path d="M43 38h74l10 74-47 21-47-21Z" fill="#111827" stroke="#f87171" strokeWidth="5" /><path d="M57 55h46v24H57Z" fill="#7f1d1d" /><path d="M43 82L18 58M117 82l25-24M57 119l-11 19M103 119l11 19" stroke="#f87171" strokeWidth="8" strokeLinecap="round" /><text x="80" y="75" fill="#fecaca" fontSize="14" textAnchor="middle" fontWeight="900">404</text></>
  }
}

function CodemonSprite({ codemon, size = 'md' }: { codemon: Codemon; size?: 'sm' | 'md' | 'lg' }) {
  const design = codemonDesigns[codemon.name] ?? { motif: 'メカユニット', design: codemon.name.charCodeAt(0) % 20 }
  const colors = attributePalette[codemon.attribute]
  return (
    <svg
      className={`codemon-svg codemon-svg-${size}`}
      viewBox="0 0 160 150"
      aria-label={codemon.name}
    >
      <defs>
        <filter id={`glow-${design.design}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <ellipse cx="80" cy="137" rx="48" ry="9" fill="rgba(0,0,0,.35)" />
      <circle cx="80" cy="78" r="58" fill={colors.a} opacity="0.12" filter={`url(#glow-${design.design})`} />
      <g stroke="#e0faff" strokeLinejoin="round" filter={`url(#glow-${design.design})`}>
        <MachineShape design={design.design} colors={colors} />
      </g>
      <circle cx="69" cy="80" r="4" fill="#020617" />
      <circle cx="91" cy="80" r="4" fill="#020617" />
      <circle cx="80" cy="102" r="7" fill={colors.c} stroke="#e0faff" strokeWidth="3" />
    </svg>
  )
}

function EvaPanel() {
  const { message, state } = useGame()
  const nextGoal = !state?.codemons.length
    ? '次の目的: プロンプトを入力して最初のコドモンを誕生させる'
    : '次の目的: バトルでビットを獲得する'
  return (
    <section className="border-b border-cyan-300/20 bg-slate-900 px-4 py-4">
      <div className="mx-auto grid max-w-5xl gap-3">
        <div className="flex gap-3">
          <EvaAvatar />
          <div className="min-w-0 rounded-md border border-cyan-300/30 bg-slate-950 p-3">
            <p className="text-xs font-bold text-pink-200">AIエヴァ</p>
            <p className="mt-1 text-sm leading-6 text-cyan-50">{message}</p>
          </div>
        </div>
        <div className="quest-strip">
          <span>NEXT</span>
          <p>{nextGoal}</p>
        </div>
      </div>
    </section>
  )
}

function IntroScreen({ setView }: { setView: (view: View) => void }) {
  const { setMessage } = useGame()
  const [step, setStep] = useState(0)
  const line = introLines[step]

  useEffect(() => {
    setMessage(line)
  }, [line, setMessage])

  const next = () => {
    if (step < introLines.length - 1) {
      setStep(step + 1)
      return
    }
    setView('generate')
  }

  return (
    <main className="intro-stage intro-cinematic mx-auto grid max-w-5xl gap-4 px-4 py-5 md:grid-cols-[1fr_1.1fr]">
      <div className="intro-darkness" />
      <div className="intro-scanline" />
      <section className="eva-lab-panel">
        <EvaAvatar large />
        <div className={`intro-core-focus ${step >= 2 ? 'intro-core-focus-visible' : ''}`}>
          <CoreDisplay compact />
          <p>シンプルなコア</p>
        </div>
        <div className="eva-nameplate">
          <p>AIエヴァ</p>
          <span>CORE WRITER</span>
        </div>
      </section>
      <section className="intro-dialog rounded-md border border-cyan-300/25 bg-slate-900/95 p-4">
        <p className="text-xs font-bold text-cyan-200">BOOT SEQUENCE {step + 1}/4</p>
        <p className="mt-4 min-h-28 text-lg font-bold leading-8 text-white">{line}</p>
        {step >= 2 && (
          <div className="mt-4 rounded-md border border-cyan-300/25 bg-cyan-300/10 p-3 text-sm font-bold text-cyan-50">
            今見えている青い核が、プロンプトを書き込むためのコアじゃ。
          </div>
        )}
        <div className="mt-5 grid grid-cols-4 gap-2">
          {introLines.map((_, index) => (
            <div
              className={`h-2 rounded ${index <= step ? 'bg-cyan-300' : 'bg-slate-700'}`}
              key={index}
            />
          ))}
        </div>
        <button
          className="mt-5 w-full rounded-md bg-cyan-300 px-4 py-4 font-black text-slate-950"
          onClick={next}
          type="button"
        >
          {step < introLines.length - 1 ? '次へ' : 'プロンプト入力へ'}
        </button>
      </section>
    </main>
  )
}

function GenerateScreen({ setView }: { setView: (view: View) => void }) {
  const { state, setState, setMessage } = useGame()
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState(false)

  const generate = async () => {
    if (!state || !prompt.trim()) return
    setBusy(true)
    try {
      if (hasSupabase) {
        await callFunction('generate-codemon', { prompt })
      }
      const isFirstCodemon = state.codemons.length === 0
      const nextState = await generateCodemonLocal(state, prompt.trim())
      setState(nextState)
      setMessage(`${nextState.codemons[0].name}が誕生したのじゃ。次は能力を確認するのじゃ。`)
      setPrompt('')
      setView(isFirstCodemon ? 'tutorial' : 'list')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '生成に失敗したのじゃ。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-5">
      <h2 className="text-xl font-black text-white">コア生成</h2>
      <div className="guide-card mt-4">
        <span>STEP 1</span>
        <p>思いついた言葉を入力して、シンプルなコアへ書き込むのじゃ。</p>
      </div>
      <textarea
        className="guide-focus mt-4 min-h-32 w-full rounded-md border border-cyan-300/30 bg-slate-950 p-4 text-base text-white outline-none focus:border-cyan-200"
        onChange={(event) => setPrompt(event.target.value)}
        placeholder="雷のドラゴン"
        value={prompt}
      />
      <button
        className="guide-pulse mt-4 w-full rounded-md bg-cyan-300 px-4 py-4 font-black text-slate-950 disabled:opacity-40"
        disabled={busy || !prompt.trim() || !state?.cores.some((core) => core.type === 'simple')}
        onClick={generate}
        type="button"
      >
        シンプルなコアに書き込む
      </button>
    </main>
  )
}

function TutorialScreen({ setView }: { setView: (view: View) => void }) {
  const { state, setMessage } = useGame()
  const firstCodemon = state?.codemons[0]

  useEffect(() => {
    setMessage('初めてのコドモン誕生じゃ。まず観察、次にバトル、余裕が出たらサルベージじゃ。')
  }, [setMessage])

  if (!firstCodemon) return null

  return (
    <main className="mx-auto max-w-5xl px-4 py-5">
      <section className="tutorial-stage rounded-md border border-cyan-300/25 bg-slate-900 p-4">
        <p className="text-xs font-bold text-cyan-200">EVA GUIDE</p>
        <div className="mt-4 grid gap-4 md:grid-cols-[180px_1fr]">
          <div className="grid place-items-center rounded-md border border-cyan-300/20 bg-slate-950 py-5">
            <CodemonSprite codemon={firstCodemon} size="lg" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white">{firstCodemon.name} 誕生</h2>
            <p className="mt-1 text-sm font-bold text-cyan-100">
              モチーフ: {codemonDesigns[firstCodemon.name]?.motif ?? 'メカユニット'}
            </p>
            <ol className="mt-4 grid gap-2 text-sm leading-6 text-cyan-50">
              <li className="tutorial-step tutorial-step-done rounded-md bg-slate-950 p-3">
                1. 生成完了。コドモンが誕生したのじゃ。
              </li>
              <li className="tutorial-step rounded-md bg-slate-950 p-3">
                2. 一覧で能力と生成プロンプトを確認するのじゃ。
              </li>
              <li className="tutorial-step tutorial-step-active rounded-md bg-slate-950 p-3">
                3. 次はバトルじゃ。ビット獲得を目指すのじゃ。
              </li>
            </ol>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            className="rounded-md border border-cyan-300/30 bg-slate-950 px-4 py-4 font-black text-cyan-100"
            onClick={() => setView('list')}
            type="button"
          >
            一覧を見る
          </button>
          <button
            className="guide-pulse rounded-md bg-cyan-300 px-4 py-4 font-black text-slate-950"
            onClick={() => setView('battle')}
            type="button"
          >
            バトルへ
          </button>
        </div>
      </section>
    </main>
  )
}

function CodemonCard({
  codemon,
  selected,
  onClick,
}: {
  codemon: Codemon
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      className={`w-full rounded-md border p-3 text-left ${
        selected ? 'border-cyan-200 bg-cyan-300/15' : 'border-cyan-300/20 bg-slate-900'
      }`}
      onClick={onClick}
      type="button"
    >
      <div className="flex items-center gap-3">
        <CodemonSprite codemon={codemon} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-black text-white">{codemon.name}</p>
            <span className={`rounded-md border px-2 py-1 text-xs font-bold ${attributeText[codemon.attribute]}`}>
              {codemon.attribute}
            </span>
          </div>
          {codemon.code && <p className="mt-2 text-xs text-lime-100">{codemon.code} 継承中</p>}
        </div>
      </div>
    </button>
  )
}

function ListScreen() {
  const { state } = useGame()
  const [selectedId, setSelectedId] = useState<string | null>(state?.codemons[0]?.id ?? null)
  const selected = state?.codemons.find((codemon) => codemon.id === selectedId) ?? state?.codemons[0]

  if (!state?.codemons.length) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 text-cyan-50">
        まだコドモンがいないのじゃ。
      </main>
    )
  }

  return (
    <main className="list-screen mx-auto grid max-w-5xl gap-4 px-4 py-5 md:grid-cols-[1fr_1.1fr]">
      <section className="space-y-2">
        <h2 className="text-xl font-black text-white">コドモン一覧</h2>
        {state.codemons.map((codemon) => (
          <CodemonCard
            codemon={codemon}
            key={codemon.id}
            onClick={() => setSelectedId(codemon.id)}
            selected={selected?.id === codemon.id}
          />
        ))}
      </section>
      {selected && (
        <section className="rounded-md border border-cyan-300/20 bg-slate-900 p-4">
          <p className="text-xs font-bold text-cyan-200">DETAIL</p>
          <div className="mt-3 grid place-items-center rounded-md border border-cyan-300/20 bg-slate-950 py-6">
            <CodemonSprite codemon={selected} size="lg" />
          </div>
          <h2 className="mt-4 text-2xl font-black text-white">{selected.name}</h2>
          <p className="mt-1 text-cyan-100">{selected.attribute}</p>
          <p className="mt-1 text-sm font-bold text-cyan-200">
            モチーフ: {codemonDesigns[selected.name]?.motif ?? 'メカユニット'}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <Stat label="HP" value={selected.hp} />
            <Stat label="攻撃" value={selected.attack} />
            <Stat label="防御" value={selected.defense} />
          </div>
          <p className="mt-4 text-xs font-bold text-cyan-200">生成プロンプト</p>
          <p className="mt-2 rounded-md bg-slate-950 p-3 text-sm leading-6 text-white">{selected.prompt}</p>
        </section>
      )}
    </main>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-cyan-300/20 bg-slate-950 p-3">
      <p className="text-xs text-cyan-200">{label}</p>
      <p className="text-lg font-black text-white">{value}</p>
    </div>
  )
}

function BattleScreen() {
  const { state, setState, setMessage } = useGame()
  const [selectedId, setSelectedId] = useState('')
  const [battle, setBattle] = useState<BattleState | null>(null)
  const [busy, setBusy] = useState(false)

  const start = async (forceError = false) => {
    if (!state || !selectedId) return
    setBusy(true)
    try {
      if (hasSupabase) {
        await callFunction('battle-start', { codemonId: selectedId, forceError })
      }
      const nextBattle = await startBattleLocal(state, selectedId, forceError)
      setBattle(nextBattle)
      setMessage(nextBattle.message)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'バトル開始に失敗したのじゃ。')
    } finally {
      setBusy(false)
    }
  }

  const act = async (action: ActionType) => {
    if (!state || !battle) return
    setBusy(true)
    try {
      if (hasSupabase) {
        await callFunction('battle-process', { battle: { ...battle, currentBit: state.player.bit }, action })
      }
      const result = await processBattleLocal(state, battle, action)
      setState(result.state)
      setBattle(result.battle)
      setMessage(result.battle.message)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '行動に失敗したのじゃ。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-5">
      <h2 className="text-xl font-black text-white">1vs1バトル</h2>
      {!battle && (
        <section className="mt-4 space-y-2">
          {state?.codemons.map((codemon) => (
            <CodemonCard
              codemon={codemon}
              key={codemon.id}
              onClick={() => setSelectedId(codemon.id)}
              selected={selectedId === codemon.id}
            />
          ))}
          <button
            className="mt-3 w-full rounded-md bg-cyan-300 px-4 py-4 font-black text-slate-950 disabled:opacity-40"
            disabled={!selectedId || busy}
            onClick={() => start(false)}
            type="button"
          >
            バトル開始
          </button>
          <button
            className="w-full rounded-md border border-red-300/60 bg-red-400/10 px-4 py-3 font-black text-red-100 disabled:opacity-40"
            disabled={!selectedId || busy}
            onClick={() => start(true)}
            type="button"
          >
            ERRØR-404と戦う
          </button>
        </section>
      )}
      {battle && (
        <section className={battle.errorEncounter ? 'error-noise mt-4' : 'mt-4'}>
          <div className="grid grid-cols-2 gap-3">
            <Fighter codemon={battle.playerCodemon} hp={battle.playerHp} />
            <Fighter codemon={battle.enemyCodemon} hp={battle.enemyHp} title={battle.enemyCodemon.title} />
          </div>
          {!battle.finished ? (
            <div className="mt-4 grid grid-cols-3 gap-2">
              {battle.choices.map((choice) => (
                <button
                  className="rounded-md bg-cyan-300 px-2 py-4 text-sm font-black text-slate-950 disabled:opacity-40"
                  disabled={busy}
                  key={choice}
                  onClick={() => act(choice)}
                  type="button"
                >
                  {choice}
                </button>
              ))}
            </div>
          ) : (
            <button
              className="mt-4 w-full rounded-md bg-cyan-300 px-4 py-4 font-black text-slate-950"
              onClick={() => setBattle(null)}
              type="button"
            >
              戻る
            </button>
          )}
        </section>
      )}
    </main>
  )
}

function Fighter({ codemon, hp, title }: { codemon: Codemon; hp: number; title?: string }) {
  return (
    <div className="rounded-md border border-cyan-300/20 bg-slate-900 p-3">
      <p className="text-xs text-cyan-200">{title ?? 'CODOMON'}</p>
      <div className="mt-2 grid place-items-center rounded-md bg-slate-950 py-4">
        <CodemonSprite codemon={codemon} />
      </div>
      <p className="mt-3 min-h-12 font-black text-white">{codemon.name}</p>
      <div className="mt-3 h-3 overflow-hidden rounded bg-slate-950">
        <div className="h-full bg-cyan-300" style={{ width: `${Math.max(0, Math.min(100, hp))}%` }} />
      </div>
      <p className="mt-1 text-right text-sm text-cyan-50">HP {hp}</p>
    </div>
  )
}

function SalvageScreen() {
  const { state, setState, setMessage } = useGame()

  const salvage = async () => {
    if (!state) return
    try {
      if (hasSupabase) {
        await callFunction('salvage', {})
      }
      const result = salvageLocal(state)
      setState(result.state)
      setMessage(`${result.item}をサルベージしたのじゃ！`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'サルベージに失敗したのじゃ。')
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-5">
      <h2 className="text-xl font-black text-white">サルベージ</h2>
      <p className="mt-2 text-sm text-cyan-50">100ビットを消費してコードを回収するのじゃ。</p>
      <button
        className="mt-4 w-full rounded-md bg-cyan-300 px-4 py-4 font-black text-slate-950 disabled:opacity-40"
        disabled={!state || state.player.bit < 100}
        onClick={salvage}
        type="button"
      >
        サルベージする
      </button>
      <Inventory />
    </main>
  )
}

function Inventory() {
  const { state } = useGame()
  return (
    <section className="mt-5 grid gap-2">
      {state?.inventory.map((item) => (
        <div className="flex justify-between rounded-md border border-cyan-300/20 bg-slate-900 p-3 text-cyan-50" key={item.id}>
          <span>{item.item_type}</span>
          <span>{item.quantity}</span>
        </div>
      ))}
    </section>
  )
}

function RebuildScreen() {
  const { state, setState, setMessage } = useGame()
  const [materialId, setMaterialId] = useState('')
  const [targetId, setTargetId] = useState('')
  const [code, setCode] = useState<CodeItem | ''>('')

  const rebuild = () => {
    if (!state || !code) return
    try {
      if (hasSupabase) {
        void callFunction('rebuild', { materialId, targetId, code })
      }
      const nextState = rebuildLocal(state, materialId, targetId, code)
      setState(nextState)
      setMessage(`${code}を継承したのじゃ！`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'リビルドに失敗したのじゃ。')
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-5">
      <h2 className="text-xl font-black text-white">リビルド</h2>
      <Select label="素材コドモン" value={materialId} onChange={setMaterialId}>
        {state?.codemons.map((codemon) => (
          <option key={codemon.id} value={codemon.id}>
            {codemon.name}
          </option>
        ))}
      </Select>
      <Select label="継承先コドモン" value={targetId} onChange={setTargetId}>
        {state?.codemons.map((codemon) => (
          <option key={codemon.id} value={codemon.id}>
            {codemon.name}
          </option>
        ))}
      </Select>
      <Select label="継承コード" value={code} onChange={(value) => setCode(value as CodeItem)}>
        {state?.inventory
          .filter((item) => item.quantity > 0)
          .map((item) => (
            <option key={item.id} value={item.item_type}>
              {item.item_type}
            </option>
          ))}
      </Select>
      <button
        className="mt-4 w-full rounded-md bg-cyan-300 px-4 py-4 font-black text-slate-950 disabled:opacity-40"
        disabled={!materialId || !targetId || !code}
        onClick={rebuild}
        type="button"
      >
        コード1つを継承
      </button>
    </main>
  )
}

function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
}) {
  return (
    <label className="mt-4 block text-sm font-bold text-cyan-100">
      {label}
      <select
        className="mt-2 w-full rounded-md border border-cyan-300/30 bg-slate-950 p-3 text-white"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        <option value="">選択</option>
        {children}
      </select>
    </label>
  )
}

function AppContent() {
  const { state } = useGame()
  const [view, setView] = useState<View>('intro')

  if (!state) {
    return <div className="grid min-h-svh place-items-center bg-slate-950 text-cyan-100">起動中じゃ...</div>
  }

  return (
    <div className="app-shell bg-slate-950 text-white">
      {view !== 'intro' && <Header view={view} setView={setView} />}
      {view !== 'intro' && <EvaPanel />}
      {view === 'intro' && <IntroScreen setView={setView} />}
      {view === 'generate' && <GenerateScreen setView={setView} />}
      {view === 'tutorial' && <TutorialScreen setView={setView} />}
      {view === 'list' && <ListScreen />}
      {view === 'battle' && <BattleScreen />}
      {view === 'salvage' && <SalvageScreen />}
      {view === 'rebuild' && <RebuildScreen />}
    </div>
  )
}

export default function App() {
  return (
    <GameProvider>
      <AppContent />
    </GameProvider>
  )
}
