import { useEffect } from 'react';
import { AppState } from 'react-native';
import EventSource from 'react-native-sse';
import { useQueryClient } from '@tanstack/react-query';
import { API_URL } from '@/lib/api';
import { expireSession, useAuth } from '@/lib/auth';

const eventKeys = {
  'batch.updated': ['batch/list', 'batch/detail', 'batches', 'activity'],
  'offer.email_updated': [
    'offer/list',
    'offer/detail',
    'delivery/list',
    'delivery/detail',
    'approval/detail',
    'activity',
  ],
  temperature: ['rooms', 'room-readings', 'batches', 'batch/list'],
  notification: ['rooms', 'room-readings', 'approvals', 'batches', 'activity', 'notifications'],
  'batch.created': ['batches', 'batch/list', 'activity'],
  'room.updated': ['rooms', 'room/list', 'batch/filter-options', 'batch/list'],
  'approval.created': ['approvals', 'approval/list', 'approval/detail', 'activity'],
  'approval.executed': [
    'approvals',
    'approval/list',
    'approval/detail',
    'batches',
    'batch/list',
    'batch/detail',
    'rooms',
    'activity',
  ],
  'approval.failed': ['approvals', 'approval/list', 'approval/detail', 'activity'],
  'approval.rejected': ['approvals', 'approval/list', 'approval/detail', 'activity'],
  'agent.job_updated': ['chat/jobs', 'chat/job', 'chat/list'],
  'chat.cleared': ['chat/list', 'chat/jobs', 'chat/job'],
  'agent.finished': [
    'chat/list',
    'chat/jobs',
    'chat/job',
    'approvals',
    'approval/list',
    'approval/detail',
    'offers',
    'offer/list',
    'offer/detail',
    'batch/list',
    'batch/detail',
    'room/list',
    'batches',
    'rooms',
    'activity',
  ],
  'agent.failed': ['chat/list', 'chat/jobs', 'chat/job', 'activity'],
} as const;
type LiveEvent = keyof typeof eventKeys;

export function useLiveEvents() {
  const client = useQueryClient();
  const token = useAuth((state) => state.session?.token);

  useEffect(() => {
    if (!token || !API_URL) return;
    let source: EventSource<LiveEvent> | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;

    const stop = () => {
      clearTimeout(reconnectTimer);
      source?.removeAllEventListeners();
      source?.close();
      source = null;
    };

    function connect() {
      if (disposed || source || (AppState.currentState && AppState.currentState !== 'active'))
        return;
      const connection = new EventSource<LiveEvent>(`${API_URL}/api/events`, {
        headers: { Authorization: `Bearer ${token}` },
        pollingInterval: 5_000,
        lineEndingCharacter: '\n',
      });
      source = connection;
      connection.addEventListener('open', () => {
        void client.invalidateQueries();
      });
      for (const event of Object.keys(eventKeys) as LiveEvent[]) {
        connection.addEventListener(event, () => {
          if (event !== 'agent.job_updated' && event !== 'chat.cleared')
            void client.invalidateQueries({ queryKey: ['dashboard/overview'] });
          for (const key of eventKeys[event]) {
            void client.invalidateQueries({ queryKey: [key] });
            if (key === 'activity') {
              void client.invalidateQueries({ queryKey: ['activity/source'] });
              void client.invalidateQueries({ queryKey: ['activity/detail'] });
            }
          }
        });
      }
      connection.addEventListener('error', (event) => {
        // Wait until the library finishes handling the XHR before closing its retry timer.
        void Promise.resolve().then(() => {
          if (disposed || source !== connection) return;
          stop();
          if (event.type === 'error' && event.xhrStatus === 401) {
            expireSession(token!);
          } else {
            reconnectTimer = setTimeout(connect, 5_000);
          }
        });
      });
    }

    connect();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') connect();
      else stop();
    });
    return () => {
      disposed = true;
      listener.remove();
      stop();
    };
  }, [token, client]);
}
