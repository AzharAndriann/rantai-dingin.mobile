import type { ApiQuery } from '../base';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  created_at: string;
}

export type ChatQuery = ApiQuery;

export interface SendChatPayload {
  message: string;
  idempotency_key: string;
}

export interface AgentReply {
  run_id: string;
  status: 'completed' | 'step_limit';
  summary: string;
}

export type AgentJobStatus = 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

export interface ChatJobAccepted {
  job_id: string;
  status: AgentJobStatus;
}

export type SendChatResponse = ChatJobAccepted | AgentReply;

export interface ClearChatResponse {
  success: boolean;
  deleted_count: number;
}

export interface ChatJob {
  id: string;
  kind: 'CHAT' | 'SYSTEM';
  requester_id: string | null;
  trigger: string;
  status: AgentJobStatus;
  result: AgentReply | null;
  error: string | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
  run: { id: string } | null;
}
