import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, usePathname } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { ChatApiError, isChatJobActive, refreshChatEffects, useChatModule } from '@/api/chat';
import type { ChatMessage, SendChatPayload } from '@/api/chat/types';
import { Screen } from '@/components/Screen';
import { QueryFeedback } from '@/components/QueryFeedback';
import { ListFooter } from '@/components/ListFooter';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { relativeTime } from '@/lib/format';

export default function Chat() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const focused = usePathname() === '/chat';
  const client = useQueryClient();
  const {
    useListMessages,
    useListJobs,
    useDetailJob,
    useSendMessage,
    useCancelJob,
    useClearHistory,
  } = useChatModule();
  const history = useListMessages(focused);
  const jobs = useListJobs(focused);
  const send = useSendMessage();
  const cancel = useCancelJob();
  const clear = useClearHistory();
  const [confirmClear, setConfirmClear] = useState(false);
  const [message, setMessage] = useState('');
  const [retryPayload, setRetryPayload] = useState<SendChatPayload | null>(null);
  const sending = useRef(false);
  const acceptedId = send.data && 'job_id' in send.data ? send.data.job_id : undefined;
  const job = useDetailJob(acceptedId, focused);
  const pendingJob = jobs.data?.find((item) => item.id !== acceptedId && isChatJobActive(item));
  const recoveredJob = useDetailJob(pendingJob?.id, focused);
  const missingJob = job.error instanceof ChatApiError && job.error.status === 404;
  const waiting = !!acceptedId && !missingJob && (!job.data || isChatJobActive(job.data));
  const currentJob = waiting
    ? (job.data ?? jobs.data?.find((item) => item.id === acceptedId))
    : ((recoveredJob.error instanceof ChatApiError && recoveredJob.error.status === 404
        ? undefined
        : recoveredJob.data) ??
      pendingJob ??
      [missingJob ? undefined : job.data, jobs.data?.[0]]
        .filter((item) => !!item)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))[0]);
  const unresolvedJobs =
    jobs.data?.filter(
      (item) =>
        isChatJobActive(item) &&
        !(item.id === job.data?.id && !isChatJobActive(job.data)) &&
        !(item.id === recoveredJob.data?.id && !isChatJobActive(recoveredJob.data)),
    ) ?? [];
  const busy = send.isPending || waiting || unresolvedJobs.length > 0;
  const uncertain = send.isError && !!retryPayload;
  const canSend =
    manager && !busy && !jobs.isPending && !jobs.isError && !clear.isPending && !confirmClear;
  const hasHistory = history.data?.pages.some((page) => page.data.length > 0) ?? false;
  const canClear =
    hasHistory && !busy && !uncertain && !jobs.isPending && !jobs.isError && !clear.isPending;
  const terminalId = currentJob && !isChatJobActive(currentJob) ? currentJob.id : undefined;
  const terminalStatus = terminalId ? currentJob?.status : undefined;

  useEffect(() => {
    if (terminalId) void refreshChatEffects(client);
  }, [terminalId, terminalStatus, client]);

  const messages = [
    ...new Map(
      (history.data?.pages.flatMap((page) => page.data) ?? []).map((item) => [item.id, item]),
    ).values(),
  ];
  // Preserve a finished answer on screen even if refreshing history temporarily fails.
  if (
    currentJob?.status === 'COMPLETED' &&
    currentJob.result?.summary &&
    !messages.some(
      (item) =>
        item.role === 'model' &&
        item.content === currentJob.result?.summary &&
        item.created_at >= currentJob.created_at,
    )
  ) {
    messages.unshift({
      id: 'job-' + currentJob.id,
      role: 'model',
      content: currentJob.result.summary,
      created_at: currentJob.finished_at ?? currentJob.created_at,
    });
  }
  messages.sort((a, b) => b.created_at.localeCompare(a.created_at));

  const submit = () => {
    if (!canSend || sending.current || (!message.trim() && !retryPayload)) return;
    sending.current = true;
    const payload = retryPayload ?? {
      message: message.trim(),
      idempotency_key:
        'chat-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
    };
    setRetryPayload(payload);
    cancel.reset();
    send.mutate(payload, {
      onSuccess: () => {
        setMessage('');
        setRetryPayload(null);
      },
      onError: (error) => {
        if (!(error instanceof ChatApiError) || !error.uncertain) setRetryPayload(null);
      },
      onSettled: () => {
        sending.current = false;
      },
    });
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => (
    <View
      className={cn(
        'mb-3 max-w-[90%] rounded-2xl p-4',
        item.role === 'user'
          ? 'self-end bg-sky-600'
          : 'self-start border border-slate-200 bg-white',
      )}
    >
      <Text
        className={cn(
          'mb-2 text-xs font-semibold',
          item.role === 'user' ? 'text-sky-100' : 'text-sky-700',
        )}
      >
        {item.role === 'user' ? 'Anda' : 'Agen SegarLaut'}
      </Text>
      <Text
        selectable
        className={cn('leading-6', item.role === 'user' ? 'text-white' : 'text-slate-800')}
      >
        {item.content}
      </Text>
      <Text
        className={cn('mt-2 text-xs', item.role === 'user' ? 'text-sky-100' : 'text-slate-400')}
      >
        {relativeTime(item.created_at)}
      </Text>
    </View>
  );

  if (!manager) return <Redirect href="/" />;

  return (
    <Screen
      title="Chat"
      subtitle="Diskusikan kondisi stok dengan agen SegarLaut"
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hapus riwayat chat"
          disabled={!canClear}
          className="rounded-xl bg-white p-3 disabled:opacity-40"
          onPress={() => {
            clear.reset();
            setConfirmClear(true);
          }}
        >
          <Ionicons name="trash-outline" size={22} color="#dc2626" />
        </Pressable>
      }
    >
      <Modal
        visible={confirmClear}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!clear.isPending) setConfirmClear(false);
        }}
      >
        <View className="flex-1 items-center justify-center bg-black/40 px-6">
          <View accessibilityViewIsModal className="w-full max-w-md rounded-2xl bg-white p-6">
            <Text className="mb-3 text-xl font-bold text-slate-900">Hapus riwayat chat?</Text>
            <Text className="leading-6 text-slate-600">
              Semua pesan percakapan akun Anda akan dihapus dan tidak dapat dikembalikan. Data
              batch, persetujuan, dan log aktivitas tetap tersimpan.
            </Text>
            {clear.error && (
              <Text accessibilityRole="alert" className="mt-3 text-red-600">
                {clear.error.message}
              </Text>
            )}
            <View className="mt-6 flex-row justify-end gap-3">
              <Pressable
                accessibilityRole="button"
                disabled={clear.isPending}
                className="rounded-xl bg-slate-100 px-4 py-3"
                onPress={() => setConfirmClear(false)}
              >
                <Text className="font-semibold text-slate-700">Batal</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={!canClear}
                className="rounded-xl bg-red-600 px-4 py-3 disabled:opacity-50"
                onPress={() =>
                  clear.mutate(undefined, {
                    onSuccess: () => {
                      send.reset();
                      cancel.reset();
                      setMessage('');
                      setRetryPayload(null);
                      setConfirmClear(false);
                    },
                  })
                }
              >
                {clear.isPending ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="font-semibold text-white">Hapus riwayat</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {history.error && messages.length > 0 && (
          <Text accessibilityRole="alert" className="px-4 text-red-600">
            Pembaruan riwayat gagal: {history.error.message}
          </Text>
        )}
        <FlatList
          className="flex-1"
          inverted
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-4 py-3"
          keyboardShouldPersistTaps="handled"
          renderItem={renderMessage}
          ListEmptyComponent={
            <View>
              <QueryFeedback
                loading={history.isPending}
                error={history.error}
                empty="Tanyakan kondisi ruang, prioritas batch, atau rekomendasi tindakan."
                retry={history.refetch}
              />
            </View>
          }
          ListFooterComponent={
            <ListFooter
              hasMore={history.hasNextPage}
              pending={history.isFetchingNextPage}
              onMore={history.fetchNextPage}
            />
          }
        />
        {(busy || jobs.isPending) && (
          <View accessibilityLiveRegion="polite" className="flex-row items-center gap-2 px-4 py-3">
            <ActivityIndicator color="#0284c7" />
            <Text className="flex-1 text-slate-500">
              {send.isPending
                ? 'Mengirim pesan…'
                : jobs.isPending
                  ? 'Memuat percakapan…'
                  : currentJob?.status === 'QUEUED'
                    ? 'Pesan menunggu giliran…'
                    : 'Agen sedang menyiapkan balasan…'}
            </Text>
            {currentJob?.status === 'QUEUED' && (
              <Pressable
                accessibilityRole="button"
                disabled={cancel.isPending}
                onPress={() => cancel.mutate(currentJob.id)}
              >
                <Text className="font-semibold text-sky-700">Batalkan</Text>
              </Pressable>
            )}
          </View>
        )}
        {currentJob?.status === 'FAILED' && (
          <Text accessibilityRole="alert" className="px-4 pb-2 text-red-600">
            {currentJob.error ?? 'Agen gagal memproses pesan.'} Tinjau riwayat dan aktivitas sebelum
            mengirim permintaan baru.
          </Text>
        )}
        {currentJob?.status === 'CANCELLED' && (
          <Text className="px-4 pb-2 text-slate-500">Pesan dalam antrean telah dibatalkan.</Text>
        )}
        {currentJob?.result?.status === 'step_limit' && (
          <Text className="px-4 pb-2 text-amber-700">
            Agen mencapai batas langkah. Tinjau ringkasan dan aktivitas sebelum melanjutkan.
          </Text>
        )}
        {(jobs.error || job.error || recoveredJob.error || cancel.error) && (
          <View className="px-4 pb-2">
            <Text accessibilityRole="alert" className="text-red-600">
              {(jobs.error ?? job.error ?? recoveredJob.error ?? cancel.error)?.message}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                cancel.reset();
                void jobs.refetch();
                if (acceptedId) void job.refetch();
                if (pendingJob?.id) void recoveredJob.refetch();
              }}
            >
              <Text className="py-2 font-semibold text-sky-700">Periksa status lagi</Text>
            </Pressable>
          </View>
        )}
        {send.error && (
          <Text accessibilityRole="alert" className="px-4 pb-2 text-red-600">
            {send.error.message}
            {uncertain ? ' Coba kirim lagi untuk memeriksa pengiriman pesan yang sama.' : ''}
          </Text>
        )}
        <View className="flex-row items-end gap-3 border-t border-slate-200 bg-white p-4">
          <TextInput
            accessibilityLabel="Pesan untuk agen"
            className="max-h-32 min-h-12 flex-1 rounded-xl bg-slate-100 px-4 py-3 text-slate-900"
            placeholder="Tulis pesan…"
            multiline
            maxLength={4000}
            value={message}
            onChangeText={setMessage}
            editable={!busy && !uncertain}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={uncertain ? 'Coba kirim pesan yang sama' : 'Kirim pesan'}
            disabled={!canSend || (!message.trim() && !retryPayload)}
            onPress={submit}
            className="rounded-xl bg-sky-600 p-3 disabled:opacity-50"
          >
            <Ionicons name={uncertain ? 'refresh' : 'send'} color="white" size={24} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
