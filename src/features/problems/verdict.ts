import type { RunResult, Verdict } from '../../api/types/problems';

const OUTPUT_CAP_BYTES = 4096;

export const VERDICT_LABEL: Record<Verdict['kind'], string> = {
  accepted: 'Accepted',
  wrong_answer: 'Wrong answer',
  execution_error: 'Execution failed',
  already_solved: 'Already solved',
  invalid: 'Invalid request',
  unauthorized: 'Session expired',
  server_error: 'Server error',
  network_error: 'Network error',
};

const isRunResult = (v: unknown): v is RunResult =>
  typeof v === 'object' &&
  v !== null &&
  typeof (v as RunResult).output === 'string' &&
  typeof (v as RunResult).status === 'number';

const bytes = (s: string) => new TextEncoder().encode(s).length;

export function classify(httpStatus: number, body: unknown): Verdict {
  if (httpStatus === 201) {
    const id = (body as { id?: unknown } | null)?.id;
    return { kind: 'accepted', solvedId: String(id ?? '') };
  }
  if (httpStatus === 409) return { kind: 'already_solved' };
  if (httpStatus === 401 || httpStatus === 403) return { kind: 'unauthorized' };

  if (httpStatus === 400 && typeof body === 'object' && body !== null) {
    const { expected, got } = body as { expected?: unknown; got?: unknown };

    if (isRunResult(got) && isRunResult(expected)) {
      // The backend forwards only the compiler's output/status object. It does
      // not provide a reason that distinguishes compilation from runtime failure.
      if (got.status !== 0) return { kind: 'execution_error', got };
      return {
        kind: 'wrong_answer',
        expected,
        got,
        truncated: bytes(got.output) >= OUTPUT_CAP_BYTES || bytes(expected.output) >= OUTPUT_CAP_BYTES,
      };
    }
  }

  if (httpStatus === 400) return { kind: 'invalid' };
  return { kind: 'server_error' };
}
