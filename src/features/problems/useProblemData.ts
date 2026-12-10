import { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';
import type { Problem, ProblemSummary, SolvedInfo } from '../../api/types/problems';

export type Load<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

export interface ProblemListData {
  problems: ProblemSummary[];
  solved: Record<string, SolvedInfo>;
}

export interface ProblemDetailData {
  problem: Problem | null;
  solved: SolvedInfo | null;
  attempt: string | null;
}

// Solved records and attempts are best effort: a failure in either must
// not stop the problem itself from loading.
export function useProblemList(): Load<ProblemListData> {
  const [state, setState] = useState<Load<ProblemListData>>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiClient.problems.list(),
      apiClient.problems.solved().catch((): Record<string, SolvedInfo> => ({})),
    ])
      .then(([problems, solved]) => {
        if (cancelled) return;
        setState({
          status: 'ready',
          data: {
            problems,
            solved,
          },
        });
      })
      .catch((error: Error) => {
        if (!cancelled) setState({ status: 'error', message: error.message });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}

// Callers key the component that uses this by `id`, so state starts fresh
// for every problem.
export function useProblem(id: string): Load<ProblemDetailData> {
  const [state, setState] = useState<Load<ProblemDetailData>>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiClient.problems.get(id),
      apiClient.problems.solved().catch((): Record<string, SolvedInfo> => ({})),
      apiClient.problems.getAttempt(id).catch((): string | null => null),
    ])
      .then(([problem, solved, attempt]) => {
        if (cancelled) return;
        setState({
          status: 'ready',
          data: {
            problem,
            solved: solved[id] ?? null,
            attempt,
          },
        });
      })
      .catch((error: Error) => {
        if (!cancelled) setState({ status: 'error', message: error.message });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  return state;
}

// Resolves user ids to usernames through GET /profile/:id (cached in the
// client). Names appear as they arrive; unknown ids simply stay missing.
export function useUsernames(ids: readonly (string | null | undefined)[]): Record<string, string> {
  const [names, setNames] = useState<Record<string, string>>({});
  const key = [...new Set(ids.filter((value): value is string => !!value))].sort().join(',');

  useEffect(() => {
    if (!key) return;
    let cancelled = false;

    Promise.all(
      key.split(',').map(async (userId) => {
        const profile = await apiClient.profiles.get(userId);
        return [userId, profile?.username] as const;
      }),
    )
      .then((entries) => {
        if (cancelled) return;
        setNames((previous) => {
          const next = { ...previous };
          for (const [userId, username] of entries) {
            if (username) next[userId] = username;
          }
          return next;
        });
      })
      .catch(() => {
        // Usernames are cosmetic.
      });

    return () => {
      cancelled = true;
    };
  }, [key]);

  return names;
}
