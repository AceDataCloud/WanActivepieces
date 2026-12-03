import { post, record } from './client';

const PENDING = new Set(['pending', 'queued', 'processing', 'running', 'in_progress', 'submitted']);
const FAILED = new Set(['failed', 'error', 'cancelled', 'canceled', 'rejected']);
const COMPLETE = new Set(['completed', 'complete', 'succeeded', 'success', 'finished']);

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function state(value: Record<string, unknown>): string {
  return (text(value.status) || text(value.state)).toLowerCase();
}

function taskPayload(value: unknown): Record<string, unknown> {
  if (typeof value !== 'string') return record(value);
  try {
    return record(JSON.parse(value));
  } catch {
    return {};
  }
}

function httpsUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? value : '';
  } catch {
    return '';
  }
}

export function submission(value: unknown) {
  const submitted = record(value);
  const taskId = text(submitted.task_id) || text(record(submitted.task).id);
  if (!taskId || submitted.success === false || submitted.error || FAILED.has(state(submitted))) {
    throw new Error('The task was not accepted. Check request history before resubmitting.');
  }
  return { task_id: taskId, status: 'pending', success: false };
}

export async function getExistingTask(token: string, taskId: string) {
  const envelope = record(await post(token, '/wan/tasks', { action: 'retrieve', id: taskId }));
  const hasResponse = 'response' in envelope;
  const payload = taskPayload(hasResponse ? envelope.response : envelope);
  const envelopeId = text(envelope.id) || text(envelope.task_id);
  const payloadId = text(payload.task_id);
  if (envelopeId !== taskId || (payloadId && payloadId !== taskId)) {
    throw new Error('No matching task was returned. Check the original task ID.');
  }

  const outerState = state(envelope);
  const innerState = state(payload);
  const missingFinish = envelope.finished_at === undefined || envelope.finished_at === '';
  const unfinished = envelope.finished_at === null || PENDING.has(outerState) || PENDING.has(innerState) ||
    (missingFinish && !FAILED.has(outerState) && !FAILED.has(innerState));
  const failed = FAILED.has(outerState) || FAILED.has(innerState) ||
    envelope.success === false || payload.success === false || Boolean(envelope.error || payload.error);
  const complete = Boolean(envelope.finished_at) || COMPLETE.has(outerState) || COMPLETE.has(innerState) ||
    (!hasResponse && payload.success === true);
  const result: Record<string, unknown> = {};
  const urls: string[] = [];
  if (!unfinished && !failed && complete) {
    for (const field of ['video_url']) {
      const url = httpsUrl(payload[field]);
      if (url) {
        result[field] = url;
        urls.push(url);
      }
    }
  }
  const success = urls.length > 0;
  return {
    task_id: taskId,
    status: unfinished ? 'pending' : failed || (complete && !success) ? 'failed' : success ? 'succeeded' : 'pending',
    success,
    trace_id: text(payload.trace_id) || text(envelope.trace_id),
    media_urls: [...new Set(urls)],
    result,
  };
}
