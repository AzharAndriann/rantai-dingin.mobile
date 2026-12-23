import { ApiRequestError } from '../request';
import type { AgentReply, ChatJob, SendChatResponse } from './types';

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === 'string' && value.length > 0;
const statuses = ['QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'];
const reply = (value: unknown): value is AgentReply =>
  record(value) &&
  text(value.run_id) &&
  ['completed', 'step_limit'].includes(String(value.status)) &&
  typeof value.summary === 'string';
const invalid = () =>
  new ApiRequestError(
    'Respons chat tidak sesuai kontrak backend. Periksa status atau ulangi pesan yang sama.',
    502,
  );

export function checkedSendResponse(value: unknown): SendChatResponse {
  if (record(value) && text(value.job_id) && statuses.includes(String(value.status)))
    return { job_id: value.job_id, status: value.status as ChatJob['status'] };
  if (reply(value)) return value;
  throw invalid();
}

export function checkedChatJob(value: unknown, expectedId?: string): ChatJob {
  if (
    !record(value) ||
    !text(value.id) ||
    (expectedId && value.id !== expectedId) ||
    !['CHAT', 'SYSTEM'].includes(String(value.kind)) ||
    !statuses.includes(String(value.status)) ||
    !text(value.created_at) ||
    !Number.isFinite(Date.parse(value.created_at)) ||
    (value.requester_id !== null && !text(value.requester_id)) ||
    (value.error !== null && typeof value.error !== 'string') ||
    (value.result !== null && !reply(value.result)) ||
    (value.status === 'COMPLETED' && !reply(value.result))
  )
    throw invalid();
  return value as unknown as ChatJob;
}
