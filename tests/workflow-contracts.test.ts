import { beforeEach, describe, expect, mock, test } from 'bun:test';
import { AxiosError, type AxiosResponse } from 'axios';
import { createAxiosTransport } from '../lib/axios-transport';
import type { Session } from '../lib/types';
import { checkedListPage } from '../api/request';
import { canRetryDelivery } from '../api/delivery/validation';
import type { EmailDelivery } from '../api/delivery/types';

const manager: Session = {
  token: 'manager-token',
  user: { id: 'm1', name: 'Manager', role: 'MANAGER', coop_id: 'c1' },
};
const staff: Session = {
  token: 'staff-token',
  user: { id: 's1', name: 'Staff', role: 'STAFF', coop_id: 'c1' },
};
const state: { session: Session | null } = { session: manager };
const client = createAxiosTransport({
  baseURL: 'https://backend.example',
  getToken: () => state.session?.token ?? null,
  onUnauthorized: () => {},
});
mock.module('../lib/auth', () => ({
  useAuth: Object.assign((selector: (value: typeof state) => unknown) => selector(state), {
    getState: () => state,
  }),
}));
mock.module('../lib/axiosClient', () => ({ axiosClient: client }));
const buyerApi = await import('../api/buyer');
const approvalApi = await import('../api/approval');
const chatApi = await import('../api/chat');
const offerApi = await import('../api/offer');
const deliveryApi = await import('../api/delivery');
const batchApi = await import('../api/batch');
const roomApi = await import('../api/room');

const buyer = {
  id: 'buyer-1',
  coop_id: 'c1',
  name: 'Pembeli',
  contact: 'buyer@example.com',
  channel: 'email' as const,
  interested_species: ['fish-1'],
  offered_price_per_kg: 50000,
};
const buyerInput = {
  name: buyer.name,
  contact: buyer.contact,
  channel: buyer.channel,
  interested_species: buyer.interested_species,
  offered_price_per_kg: buyer.offered_price_per_kg,
};
const approval = {
  id: 'approval-1',
  action: 'Kirim penawaran',
  reason: 'Stok perlu ditawarkan',
  status: 'PENDING',
  impact_rp: 500000,
  alternatives: null,
};
const offer = {
  id: 'offer-1',
  batch_id: 'batch-1',
  buyer_id: buyer.id,
  price_per_kg: 50000,
  message: 'Penawaran ikan',
  status: 'DRAFT',
  buyer,
  email_delivery: null,
};
const email: EmailDelivery = {
  id: 'email-1',
  offer_id: offer.id,
  approval_id: approval.id,
  recipient: buyer.contact,
  from_address: 'sender@example.com',
  reply_to: 'manager@example.com',
  subject: 'Penawaran',
  status: 'FAILED',
  attempts: 1,
  uncertain: false,
  first_attempt_at: '2026-12-24T01:00:00Z',
  next_attempt_at: '2026-12-24T01:00:00Z',
  accepted_at: null,
  provider_message_id: null,
  error: 'timeout',
  created_at: '2026-12-24T01:00:00Z',
  updated_at: '2026-12-24T01:00:00Z',
};
let calls: { url: string; method: string; data: unknown; key: unknown }[] = [];
let status = 200;
let payload: unknown;
const run = (work: () => unknown) => Promise.resolve().then(work);
beforeEach(() => {
  state.session = manager;
  calls = [];
  status = 200;
  payload = null;
  client.defaults.adapter = async (config) => {
    calls.push({
      url: config.url!,
      method: config.method!,
      data: typeof config.data === 'string' ? JSON.parse(config.data) : config.data,
      key: config.headers.get('Idempotency-Key'),
    });
    const response: AxiosResponse = {
      status,
      data: payload,
      statusText: 'result',
      headers: {},
      config,
    };
    if (status >= 400)
      throw new AxiosError('request failed', 'ERR_BAD_RESPONSE', config, undefined, response);
    return response;
  };
});

describe('feature requests and role access', () => {
  test('staff cannot read or modify buyers, send chat, create offers or send email', async () => {
    state.session = staff;
    const actions = [
      () => buyerApi.getBuyers(),
      () =>
        roomApi.getRoomReadings('room-1', {
          from: '2026-12-28T00:00:00Z',
          to: '2026-12-29T00:00:00Z',
          page: 1,
          page_size: 250,
        }),
      () => buyerApi.getBuyerDetail('buyer-1'),
      () => buyerApi.saveBuyer({ values: buyerInput }),
      () => buyerApi.deleteBuyer('buyer-1'),
      () => chatApi.sendChatMessage({ message: 'Kiểm tra', idempotency_key: 'key-1' }),
      () => chatApi.clearChatHistory(),
      () =>
        offerApi.saveOfferDraft({
          values: {
            batch_id: 'b1',
            buyer_id: 'buyer-1',
            price_per_kg: 50000,
            message: 'Penawaran',
          },
        }),
      () => offerApi.requestOfferSend({ id: 'offer-1', reason: 'Kirim email' }),
      () => deliveryApi.runDeliveryAction({ id: 'email-1', action: 'retry' }),
      () => approvalApi.decideApproval('approval-1', { decision: 'approve' }),
    ];
    for (const action of actions) await expect(run(action)).rejects.toMatchObject({ status: 403 });
    expect(calls).toHaveLength(0);
  });
  test('staff may view approval history without being allowed to decide', async () => {
    state.session = staff;
    payload = { data: [approval], meta: { total: 1, total_page: 1, page: 1, page_size: 20 } };
    expect((await approvalApi.getApprovals({ page: 1, page_size: 20 })).data).toHaveLength(1);
    expect(calls[0]?.url).toBe('/api/approvals');
  });
  test('expired sessions cannot start a manager write', async () => {
    state.session = null;
    await expect(run(() => buyerApi.saveBuyer({ values: buyerInput }))).rejects.toMatchObject({
      status: 401,
    });
    expect(calls).toHaveLength(0);
  });
  test('buyer create, edit and delete use the expected endpoints and snake_case payload', async () => {
    payload = buyer;
    await buyerApi.saveBuyer({ values: buyerInput });
    await buyerApi.saveBuyer({ id: buyer.id, values: buyerInput });
    payload = { success: true };
    await buyerApi.deleteBuyer(buyer.id);
    expect(calls.map((item) => [item.method, item.url])).toEqual([
      ['post', '/api/buyers'],
      ['patch', '/api/buyers/buyer-1'],
      ['delete', '/api/buyers/buyer-1'],
    ]);
    expect(calls[0]?.data).toEqual(buyerInput);
  });
  test('duplicate species IDs or malformed email fail before sending buyer writes', async () => {
    await expect(
      run(() =>
        buyerApi.saveBuyer({ values: { ...buyerInput, interested_species: ['fish-1', 'fish-1'] } }),
      ),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      run(() => buyerApi.saveBuyer({ values: { ...buyerInput, contact: 'invalid-email' } })),
    ).rejects.toMatchObject({ status: 400 });
    expect(calls).toHaveLength(0);
  });
  test('backend validation and lock failures are preserved without automatic retries', async () => {
    status = 409;
    payload = { error: 'Selesaikan usulan aktif.' };
    await expect(run(() => buyerApi.deleteBuyer(buyer.id))).rejects.toMatchObject({
      status: 409,
      uncertain: false,
    });
    expect(calls).toHaveLength(1);
  });
  test('approval decisions use separate endpoints and rejection includes a trimmed reason', async () => {
    payload = { ...approval, status: 'APPROVED' };
    await approvalApi.decideApproval(approval.id, { decision: 'approve' });
    payload = { ...approval, status: 'REJECTED' };
    await approvalApi.decideApproval(approval.id, {
      decision: 'reject',
      reason: '  Harga tidak sesuai  ',
    });
    expect(calls[0]).toMatchObject({ url: '/api/approvals/approval-1/approve', data: {} });
    expect(calls[1]).toMatchObject({
      url: '/api/approvals/approval-1/reject',
      data: { reason: 'Harga tidak sesuai' },
    });
  });
  test('empty rejection reason cannot submit a decision', async () => {
    await expect(
      run(() => approvalApi.decideApproval(approval.id, { decision: 'reject', reason: '  ' })),
    ).rejects.toMatchObject({ status: 400 });
    expect(calls).toHaveLength(0);
  });
  test('chat retries retain the same idempotency key and are requested explicitly', async () => {
    const input = { message: 'Prioritas stok?', idempotency_key: 'same-key' };
    status = 503;
    payload = { error: 'Layanan tidak tersedia.' };
    await expect(chatApi.sendChatMessage(input)).rejects.toMatchObject({ uncertain: true });
    expect(calls).toHaveLength(1);
    status = 202;
    payload = { job_id: 'job-1', status: 'QUEUED' };
    expect(await chatApi.sendChatMessage(input)).toEqual({ job_id: 'job-1', status: 'QUEUED' });
    expect(calls.map((item) => item.key)).toEqual(['same-key', 'same-key']);
    expect(calls[0]?.data).toEqual({ message: input.message, async: true });
  });
  test('malformed chat responses remain uncertain rather than being shown as accepted', async () => {
    payload = {};
    await expect(
      chatApi.sendChatMessage({ message: 'Stok?', idempotency_key: 'same-key' }),
    ).rejects.toMatchObject({ status: 502, uncertain: true });
  });
  test('offer drafts and send requests never automatically approve or send email', async () => {
    payload = offer;
    await offerApi.saveOfferDraft({
      values: {
        batch_id: offer.batch_id,
        buyer_id: buyer.id,
        price_per_kg: offer.price_per_kg,
        message: offer.message,
      },
    });
    payload = approval;
    await offerApi.requestOfferSend({ id: offer.id, reason: 'Kirim penawaran email.' });
    expect(calls.map((item) => item.url)).toEqual([
      '/api/offers',
      '/api/offers/offer-1/request-send',
    ]);
  });
  test('email retry/cancel stay explicit and preserve unknown outcomes', async () => {
    payload = { ...email, status: 'QUEUED' };
    await deliveryApi.runDeliveryAction({ id: email.id, action: 'retry' });
    payload = { ...email, status: 'CANCELLED' };
    await deliveryApi.runDeliveryAction({ id: email.id, action: 'cancel' });
    status = 502;
    payload = 'Bad gateway';
    await expect(
      deliveryApi.runDeliveryAction({ id: email.id, action: 'retry' }),
    ).rejects.toMatchObject({ uncertain: true });
    expect(calls.map((item) => item.url)).toEqual([
      '/api/email-deliveries/email-1/retry',
      '/api/email-deliveries/email-1/cancel',
      '/api/email-deliveries/email-1/retry',
    ]);
  });
  test('email eligibility blocks uncertain status, exhausted attempts and the expired retry window', () => {
    const now = Date.parse('2026-12-24T02:00:00Z');
    expect(canRetryDelivery(email, now)).toBe(true);
    for (const item of [
      { ...email, uncertain: true },
      { ...email, attempts: 5 },
      { ...email, status: 'ACCEPTED' as const },
      { ...email, first_attempt_at: '2026-12-23T01:00:00Z' },
    ])
      expect(canRetryDelivery(item, now)).toBe(false);
  });
  test('valid empty lists are distinct from malformed, partial or duplicate data', () => {
    const meta = { total: 0, total_page: 0, page: 1, page_size: 20 };
    expect(checkedListPage({ data: [], meta }, 1).data).toEqual([]);
    expect(() =>
      checkedListPage({ data: [], meta: { ...meta, total: 1, total_page: 1 } }, 1),
    ).toThrow('kontrak');
    expect(() =>
      checkedListPage({ data: [buyer, buyer], meta: { ...meta, total: 2, total_page: 1 } }, 1),
    ).toThrow('kontrak');
    expect(() =>
      checkedListPage({ data: [null], meta: { ...meta, total: 1, total_page: 1 } }, 1),
    ).toThrow('kontrak');
  });
});

test('malformed batch details and photo URLs fail as visible API errors', async () => {
  payload = { id: 'batch-1' };
  await expect(batchApi.getBatchDetail('batch-1')).rejects.toMatchObject({ status: 502 });
  payload = { photo_key: 'c1/photo.jpg', photo_url: 'not-a-url' };
  await expect(batchApi.getBatchPhoto('batch-1')).rejects.toMatchObject({ status: 502 });
});

test('history sends fixed ISO bounds and snake_case pagination on every page with cancellation', async () => {
  const bounds = { from: '2026-12-28T00:00:00Z', to: '2026-12-29T00:00:00Z', page_size: 2 };
  const signal = new AbortController().signal;
  const requests: { params: unknown; signal: unknown; authorization: unknown; url: unknown }[] = [];
  client.defaults.adapter = async (config) => {
    requests.push({
      params: config.params,
      signal: config.signal,
      authorization: config.headers.get('Authorization'),
      url: config.url,
    });
    const page = config.params.page;
    return {
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
      data: {
        room: { id: 'room-1', name: 'Ruang A', max_temp_c: 4 },
        from: bounds.from,
        to: bounds.to,
        data: Array.from({ length: page === 1 ? 2 : 1 }, (_, index) => ({
          id: 'reading-' + (page * 2 + index),
          room_id: 'room-1',
          temp_c: 3,
          source: 'sensor',
          recorded_at: '2026-12-28T01:00:00Z',
          above_limit: false,
        })),
        meta: { total: 3, total_page: 2, page, page_size: 2 },
      },
    };
  };
  for (const page of [1, 2]) {
    const result = await roomApi.getRoomReadings('room-1', { ...bounds, page }, signal);
    expect(result.meta.page).toBe(page);
  }
  expect(requests).toEqual(
    [1, 2].map((page) => ({
      params: { ...bounds, page },
      signal,
      authorization: 'Bearer manager-token',
      url: '/api/rooms/room-1/readings',
    })),
  );
});

test('expired sessions cannot load history', async () => {
  state.session = null;
  await expect(
    roomApi.getRoomReadings('room-1', {
      from: '2026-12-28T00:00:00Z',
      to: '2026-12-29T00:00:00Z',
      page: 1,
      page_size: 250,
    }),
  ).rejects.toMatchObject({ status: 401 });
  expect(calls).toHaveLength(0);
});
