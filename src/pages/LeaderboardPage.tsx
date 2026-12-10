import { useEffect, useState } from 'react'
import { Trophy, RefreshCw } from 'lucide-react'
import { Heading, Body, Mono } from '../design/typography'
import { apiClient } from '../api/client'
import type { LeaderboardEntry } from '../api/types/problems'

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiClient.problems.leaderboard()
      .then((result) => { if (active) setEntries(result) })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load rankings.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <Mono size="label" className="text-signal">CODEMAYHEM // COMMUNITY RANKINGS</Mono>
        <Heading level={1}>Leaderboard</Heading>
        <Body className="text-graphite">
          Ranked by publicly shared solved problems. Private solves are not included because the backend only exposes public solved records.
        </Body>
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border border-fail/40 p-4 text-sm text-fail">
          {error}
          <button type="button" onClick={() => window.location.reload()} className="inline-flex items-center gap-2 font-mono text-xs underline">
            <RefreshCw size={12} /> RETRY
          </button>
        </div>
      )}

      <section className="overflow-hidden border border-graphite/30">
        <div className="grid grid-cols-[56px_1fr_110px] gap-3 border-b border-graphite/30 bg-white/[0.025] px-4 py-3 font-mono text-[10px] text-graphite">
          <span>RANK</span><span>COMPETITOR</span><span className="text-right">PUBLIC SOLVES</span>
        </div>
        {loading ? (
          <p className="px-4 py-10 text-center font-mono text-xs text-graphite">LOADING RANKINGS...</p>
        ) : entries.length ? (
          entries.map((entry, index) => (
            <div key={entry.userId} className="grid grid-cols-[56px_1fr_110px] items-center gap-3 border-b border-graphite/15 px-4 py-4 last:border-0">
              <span className={index < 3 ? 'font-mono text-sm text-signal' : 'font-mono text-sm text-graphite'}>
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="flex min-w-0 items-center gap-2 truncate text-sm text-chalk">
                {index === 0 && <Trophy size={14} className="shrink-0 text-signal" />}
                <span className="truncate">{entry.username}</span>
              </span>
              <span className="text-right font-mono text-sm text-chalk">{entry.publicSolves}</span>
            </div>
          ))
        ) : (
          <div className="px-4 py-10 text-center">
            <p className="text-sm text-chalk">No public solves yet.</p>
            <p className="mt-2 text-xs text-graphite">Share a solution from a solved problem to appear in the rankings.</p>
          </div>
        )}
      </section>
    </div>
  )
}
