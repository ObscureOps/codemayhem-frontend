import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bookmark, CheckCircle2, Code2, RefreshCw } from 'lucide-react'
import { Heading, Body, Mono } from '../design/typography'
import { apiClient } from '../api/client'
import type { Marks, ProblemSummary, SolvedInfo } from '../api/types/problems'

type DashboardData = {
  problems: ProblemSummary[]
  solved: Record<string, SolvedInfo>
  marks: Marks
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([
      apiClient.problems.list(),
      apiClient.problems.solved(),
      apiClient.problems.marks(),
    ])
      .then(([problems, solved, marks]) => {
        if (active) setData({ problems, solved, marks })
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load dashboard data.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [])

  const recentProblems = useMemo(
    () => [...(data?.problems ?? [])]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, 5),
    [data?.problems],
  )

  const solvedCount = data ? Object.keys(data.solved).length : 0
  const bookmarkedCount = data?.marks.bookmarked.length ?? 0
  const totalProblems = data?.problems.length ?? 0

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Mono size="label" className="text-signal">CODEMAYHEM // COMMAND CENTER</Mono>
          <Heading level={1}>Dashboard</Heading>
          <Body className="text-graphite">Your problem library and practice activity, pulled from your account.</Body>
        </div>
        <Link to="/problems" className="inline-flex items-center gap-2 border border-signal px-4 py-2 font-mono text-xs text-signal transition-colors hover:bg-signal hover:text-ink">
          BROWSE PROBLEMS <ArrowRight size={14} />
        </Link>
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border border-fail/40 bg-fail/5 p-4 text-sm text-fail">
          <span>{error}</span>
          <button type="button" onClick={() => window.location.reload()} className="inline-flex items-center gap-2 font-mono text-xs underline">
            <RefreshCw size={12} /> RETRY
          </button>
        </div>
      )}

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Account statistics">
        <StatCard icon={<Code2 size={16} />} label="AVAILABLE PROBLEMS" value={loading ? '—' : totalProblems} />
        <StatCard icon={<CheckCircle2 size={16} />} label="VISIBLE SOLVES" value={loading ? '—' : solvedCount} note="Only solves readable under your current visibility permissions." />
        <StatCard icon={<Bookmark size={16} />} label="BOOKMARKED" value={loading ? '—' : bookmarkedCount} />
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-graphite/30 pb-3">
          <Heading level={2}>Recently added problems</Heading>
          <Link to="/problems" className="font-mono text-[10px] text-graphite underline underline-offset-4 hover:text-signal">VIEW ALL</Link>
        </div>

        {loading ? (
          <p className="py-8 text-center font-mono text-xs text-graphite">LOADING ACCOUNT DATA...</p>
        ) : recentProblems.length ? (
          <div className="divide-y divide-graphite/20 border-y border-graphite/20">
            {recentProblems.map((problem) => (
              <Link key={problem.id} to={`/problems/${problem.id}`} className="group flex flex-wrap items-center justify-between gap-3 py-4 transition-colors hover:bg-white/[0.02]">
                <div className="min-w-0">
                  <p className="truncate text-sm text-chalk group-hover:text-signal">{problem.title}</p>
                  <p className="mt-1 font-mono text-[10px] text-graphite">{problem.language} // {problem.difficulty}</p>
                </div>
                <ArrowRight size={14} className="shrink-0 text-graphite group-hover:text-signal" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="border border-graphite/30 px-5 py-8 text-center">
            <p className="text-sm text-chalk">No problems are available yet.</p>
            <p className="mt-2 text-xs text-graphite">When problems are added, they will appear here.</p>
          </div>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <QuickLink to="/freestyle" title="Freestyle workspace" description="Open the compiler workspace and run your own source files." />
        <QuickLink to="/problems/new" title="Create a problem" description="Author a challenge and configure its judge inputs." />
      </section>
    </div>
  )
}

function StatCard({ icon, label, value, note }: { icon: ReactNode; label: string; value: number | string; note?: string }) {
  return (
    <div className="border border-graphite/30 bg-white/[0.015] p-4">
      <div className="flex items-center gap-2 text-signal">{icon}<Mono size="label" className="text-graphite">{label}</Mono></div>
      <p className="mt-4 font-mono text-3xl text-chalk">{value}</p>
      {note && <p className="mt-2 text-[10px] leading-4 text-graphite">{note}</p>}
    </div>
  )
}

function QuickLink({ to, title, description }: { to: string; title: string; description: string }) {
  return (
    <Link to={to} className="group flex items-start justify-between gap-4 border border-graphite/30 p-4 transition-colors hover:border-signal/60">
      <div>
        <p className="text-sm text-chalk group-hover:text-signal">{title}</p>
        <p className="mt-2 text-xs leading-5 text-graphite">{description}</p>
      </div>
      <ArrowRight size={14} className="mt-0.5 shrink-0 text-graphite group-hover:text-signal" />
    </Link>
  )
}
