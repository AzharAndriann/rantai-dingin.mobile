import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { QueryFeedback } from '@/components/QueryFeedback';
import { ListFooter } from '@/components/ListFooter';
import { useChat, useSendChat } from '@/hooks/useApi';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { relativeTime } from '@/lib/format';

export default function Chat() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const query = useChat(manager);
  const send = useSendChat();
  const [message, setMessage] = useState('');
  const messages = query.data?.pages.flat() ?? [];
  const submit = () => {
    if (!manager || !message.trim() || send.isPending) return;
    send.mutate(message.trim(), { onSuccess: () => setMessage('') });
  };
  return (
    <Screen title="Chat" subtitle="Diskusikan kondisi stok dengan agen SegarLaut">
      {manager ? (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {query.error && messages.length > 0 && (
            <Text className="px-4 text-red-600">Pembaruan gagal: {query.error.message}</Text>
          )}
          <FlatList
            className="flex-1"
            inverted
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerClassName="px-4 py-3"
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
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
                  className={cn(
                    'leading-6',
                    item.role === 'user' ? 'text-white' : 'text-slate-800',
                  )}
                >
                  {item.content}
                </Text>
                <Text
                  className={cn(
                    'mt-2 text-xs',
                    item.role === 'user' ? 'text-sky-100' : 'text-slate-400',
                  )}
                >
                  {relativeTime(item.created_at)}
                </Text>
              </View>
            )}
            ListHeaderComponent={
              send.isPending ? (
                <View className="flex-row items-center gap-2 py-4">
                  <ActivityIndicator color="#0284c7" />
                  <Text className="text-slate-500">Agen sedang menyiapkan balasan…</Text>
                </View>
              ) : undefined
            }
            ListEmptyComponent={
              <QueryFeedback
                loading={query.isPending}
                error={query.error}
                empty="Tanyakan kondisi ruang, prioritas batch, atau rekomendasi tindakan."
                retry={query.refetch}
              />
            }
            ListFooterComponent={
              <ListFooter
                hasMore={query.hasNextPage}
                pending={query.isFetchingNextPage}
                onMore={query.fetchNextPage}
              />
            }
          />
          {send.error && (
            <Text accessibilityRole="alert" className="px-4 pb-2 text-red-600">
              {send.error.message} Periksa riwayat sebelum mengirim ulang.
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
              editable={!send.isPending}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kirim pesan"
              disabled={!message.trim() || send.isPending}
              onPress={submit}
              className="rounded-xl bg-sky-600 p-3 disabled:opacity-50"
            >
              <Ionicons name="send" color="white" size={24} />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      ) : (
        <View className="p-8">
          <Text className="text-center text-slate-500">
            Chat agen hanya tersedia untuk manajer.
          </Text>
        </View>
      )}
    </Screen>
  );
}
