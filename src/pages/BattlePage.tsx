import { Link } from 'react-router-dom'
import { ArrowRight, Radio, ShieldAlert } from 'lucide-react'
import { Heading, Body, Mono } from '../design/typography'

export default function BattlePage() {
  return (
    <div className="mx-auto max-w-2xl space-y-7 py-8">
      <div className="space-y-2">
        <Mono size="label" className="text-signal">CODEMAYHEM // LIVE ARENA</Mono>
        <Heading level={1}>Code Battle</Heading>
        <Body className="text-graphite">
          Live multiplayer battles are not connected yet because the supplied backend does not define battle rooms, matchmaking, opponent state, or a battle transport.
        </Body>
      </div>

      <section className="border border-signal/30 bg-signal/[0.035] p-5">
        <div className="flex items-center gap-2 font-mono text-xs text-signal">
          <ShieldAlert size={15} /> BACKEND CAPABILITY NOT AVAILABLE
        </div>
        <p className="mt-3 text-sm leading-6 text-chalk">
          The current API and compiler support individual problem submissions and standalone code execution. They do not provide the server-authoritative room lifecycle required for a real-time battle.
        </p>
        <p className="mt-3 text-xs leading-5 text-graphite">
          This screen intentionally does not create fake opponents, countdowns, or match results. Those would look interactive but would not be backed by real server state.
        </p>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link to="/problems" className="inline-flex items-center gap-2 border border-signal bg-signal px-4 py-2.5 font-mono text-xs text-ink">
          PRACTICE PROBLEMS <ArrowRight size={13} />
        </Link>
        <Link to="/freestyle" className="inline-flex items-center gap-2 border border-graphite/40 px-4 py-2.5 font-mono text-xs text-chalk hover:border-signal">
          <Radio size={13} /> OPEN COMPILER
        </Link>
      </div>
    </div>
  )
}
