import type {
  MeetingRoom,
  Meeting,
  RoomAvailability,
  UsageStats,
  DailyUsage,
  HourlyUsage,
  AnalyticsSummary
} from './types';

const API_BASE = '/api';

async function fetchJson<T>(endpoint: string): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`);
  if (!response.ok) {
    throw new Error(`API error: ${response.statusText}`);
  }
  return response.json();
}

export const api = {
  getRooms: () => fetchJson<MeetingRoom[]>('/rooms'),

  getRoom: (roomId: string) => fetchJson<MeetingRoom>(`/rooms/${roomId}`),

  getRoomSchedule: (roomId: string, start?: string, end?: string) => {
    const params = new URLSearchParams();
    if (start) params.append('start', start);
    if (end) params.append('end', end);
    const query = params.toString() ? `?${params}` : '';
    return fetchJson<Meeting[]>(`/rooms/${roomId}/schedule${query}`);
  },

  getRoomAvailability: (roomId: string) =>
    fetchJson<RoomAvailability>(`/rooms/${roomId}/availability`),

  getAllAvailability: () => fetchJson<RoomAvailability[]>('/availability'),

  getRoomStats: (roomId: string, start?: string, end?: string) => {
    const params = new URLSearchParams();
    if (start) params.append('start', start);
    if (end) params.append('end', end);
    const query = params.toString() ? `?${params}` : '';
    return fetchJson<UsageStats>(`/rooms/${roomId}/stats${query}`);
  },

  getRoomDailyUsage: (roomId: string, start?: string, end?: string) => {
    const params = new URLSearchParams();
    if (start) params.append('start', start);
    if (end) params.append('end', end);
    const query = params.toString() ? `?${params}` : '';
    return fetchJson<DailyUsage[]>(`/rooms/${roomId}/daily-usage${query}`);
  },

  getRoomHourlyUsage: (roomId: string, start?: string, end?: string) => {
    const params = new URLSearchParams();
    if (start) params.append('start', start);
    if (end) params.append('end', end);
    const query = params.toString() ? `?${params}` : '';
    return fetchJson<HourlyUsage[]>(`/rooms/${roomId}/hourly-usage${query}`);
  },

  getAnalyticsSummary: (start?: string, end?: string) => {
    const params = new URLSearchParams();
    if (start) params.append('start', start);
    if (end) params.append('end', end);
    const query = params.toString() ? `?${params}` : '';
    return fetchJson<AnalyticsSummary>(`/analytics/summary${query}`);
  },

  getAllRoomStats: (start?: string, end?: string) => {
    const params = new URLSearchParams();
    if (start) params.append('start', start);
    if (end) params.append('end', end);
    const query = params.toString() ? `?${params}` : '';
    return fetchJson<UsageStats[]>(`/analytics/all-stats${query}`);
  }
};
