import { expect, test } from 'bun:test';
import { checkedSendResponse, checkedChatJob } from '../api/chat/contract';
import type { ChatJob, AgentReply } from '../api/chat/types';

test('accepts queued and terminal chat responses and preserves the job identity', () => {
  expect(checkedSendResponse({ job_id: 'j1', status: 'QUEUED' })).toEqual({
    job_id: 'j1',
    status: 'QUEUED',
  });
  const result: AgentReply = { run_id: 'r1', status: 'completed', summary: 'Selesai' };
  const job: ChatJob = {
    trigger: 'chat',
    started_at: null,
    finished_at: '2026-12-24T01:00:10Z',
    run: { id: 'r1' },
    id: 'j1',
    kind: 'CHAT',
    status: 'COMPLETED',
    created_at: '2026-12-24T01:00:00Z',
    requester_id: 'u1',
    error: null,
    result,
  };
  expect(checkedChatJob(job, 'j1')).toEqual(job);
  expect(() => checkedChatJob(job, 'another-job')).toThrow('kontrak');
  expect(() => checkedChatJob({ ...job, result: null })).toThrow('kontrak');
});
test('rejects malformed chat replies so uncertain sends can retain their original idempotency key', () => {
  for (const value of [
    null,
    {},
    { job_id: 'j1', status: 'unknown' },
    { run_id: 'r1', status: 'completed' },
  ])
    expect(() => checkedSendResponse(value)).toThrow('kontrak');
});
