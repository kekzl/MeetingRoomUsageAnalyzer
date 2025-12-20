export type RoomStatus = 'available' | 'busy' | 'tentative' | 'outOfOffice' | 'unknown';

export interface MeetingRoom {
  id: string;
  name: string;
  email: string;
  capacity?: number;
  building?: string;
  floor?: number;
  location?: string;
  audio_device_name?: string;
  video_device_name?: string;
  display_device_name?: string;
}

export interface Meeting {
  id: string;
  subject: string;
  start_time: string;
  end_time: string;
  organizer?: string;
  attendee_count: number;
  is_all_day: boolean;
  room_id: string;
}

export interface RoomAvailability {
  room_id: string;
  room_name: string;
  status: RoomStatus;
  current_meeting?: Meeting;
  next_meeting?: Meeting;
  availability_view: string;
}

export interface UsageStats {
  room_id: string;
  room_name: string;
  total_meetings: number;
  total_hours: number;
  utilization_percentage: number;
  average_meeting_duration: number;
  peak_hours: number[];
  busiest_day?: string;
}

export interface DailyUsage {
  date: string;
  total_meetings: number;
  total_hours: number;
  utilization_percentage: number;
}

export interface HourlyUsage {
  hour: number;
  meeting_count: number;
  average_duration: number;
}

export interface AnalyticsSummary {
  total_rooms: number;
  total_meetings: number;
  average_utilization: number;
  most_used_room?: string;
  least_used_room?: string;
  total_meeting_hours: number;
  rooms_available_now: number;
}
