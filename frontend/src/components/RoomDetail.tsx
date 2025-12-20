import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Building2,
  Users,
  MapPin,
  Video,
  Monitor,
  Mic,
  Mail,
  Calendar,
  Clock,
  TrendingUp,
  CheckCircle,
  XCircle
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { api } from '../api';
import type { MeetingRoom, Meeting, RoomAvailability, UsageStats, DailyUsage, HourlyUsage } from '../types';

interface RoomDetailProps {
  room: MeetingRoom;
  onBack: () => void;
}

export default function RoomDetail({ room, onBack }: RoomDetailProps) {
  const [availability, setAvailability] = useState<RoomAvailability | null>(null);
  const [stats, setStats] = useState<UsageStats | null>(null);
  const [schedule, setSchedule] = useState<Meeting[]>([]);
  const [dailyUsage, setDailyUsage] = useState<DailyUsage[]>([]);
  const [hourlyUsage, setHourlyUsage] = useState<HourlyUsage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [availData, statsData, scheduleData, dailyData, hourlyData] = await Promise.all([
          api.getRoomAvailability(room.id),
          api.getRoomStats(room.id),
          api.getRoomSchedule(room.id),
          api.getRoomDailyUsage(room.id),
          api.getRoomHourlyUsage(room.id)
        ]);
        setAvailability(availData);
        setStats(statsData);
        setSchedule(scheduleData);
        setDailyUsage(dailyData);
        setHourlyUsage(hourlyData);
      } catch (error) {
        console.error('Failed to fetch room details:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [room.id]);

  if (loading) {
    return <LoadingState />;
  }

  const todaySchedule = schedule.filter(meeting => {
    const meetingDate = new Date(meeting.start_time).toDateString();
    const today = new Date().toDateString();
    return meetingDate === today;
  });

  const hourlyData = hourlyUsage
    .filter(h => h.hour >= 7 && h.hour <= 19)
    .map(h => ({
      hour: `${h.hour}:00`,
      meetings: h.meeting_count
    }));

  const recentDaily = dailyUsage.slice(-7).map(d => ({
    date: new Date(d.date).toLocaleDateString('en-US', { weekday: 'short' }),
    utilization: d.utilization_percentage
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={onBack}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{room.name}</h2>
          <p className="text-gray-500">{room.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Room Info Card */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Room Information
          </h3>

          <div className="space-y-4">
            {/* Status */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <span className="text-sm text-gray-500">Current Status</span>
              <StatusBadge status={availability?.status ?? 'unknown'} />
            </div>

            {/* Details */}
            {room.capacity && (
              <DetailRow
                icon={<Users className="w-4 h-4" />}
                label="Capacity"
                value={`${room.capacity} people`}
              />
            )}
            {room.building && (
              <DetailRow
                icon={<Building2 className="w-4 h-4" />}
                label="Building"
                value={room.building}
              />
            )}
            {room.floor && (
              <DetailRow
                icon={<MapPin className="w-4 h-4" />}
                label="Floor"
                value={`Floor ${room.floor}`}
              />
            )}
            {room.location && (
              <DetailRow
                icon={<MapPin className="w-4 h-4" />}
                label="Location"
                value={room.location}
              />
            )}
            {room.video_device_name && (
              <DetailRow
                icon={<Video className="w-4 h-4" />}
                label="Video"
                value={room.video_device_name}
              />
            )}
            {room.audio_device_name && (
              <DetailRow
                icon={<Mic className="w-4 h-4" />}
                label="Audio"
                value={room.audio_device_name}
              />
            )}
            {room.display_device_name && (
              <DetailRow
                icon={<Monitor className="w-4 h-4" />}
                label="Display"
                value={room.display_device_name}
              />
            )}
          </div>
        </div>

        {/* Usage Stats */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Usage Statistics (30 Days)
          </h3>

          {stats && (
            <div className="space-y-4">
              <StatItem
                icon={<Calendar className="w-5 h-5 text-blue-500" />}
                label="Total Meetings"
                value={stats.total_meetings.toString()}
              />
              <StatItem
                icon={<Clock className="w-5 h-5 text-purple-500" />}
                label="Total Hours"
                value={`${stats.total_hours.toFixed(1)}h`}
              />
              <StatItem
                icon={<TrendingUp className="w-5 h-5 text-green-500" />}
                label="Utilization"
                value={`${stats.utilization_percentage}%`}
                highlight={stats.utilization_percentage >= 50}
              />
              <StatItem
                icon={<Clock className="w-5 h-5 text-orange-500" />}
                label="Avg Duration"
                value={`${stats.average_meeting_duration.toFixed(1)}h`}
              />

              <div className="pt-4 border-t border-gray-100">
                <p className="text-sm text-gray-500 mb-2">Peak Hours</p>
                <div className="flex gap-2">
                  {stats.peak_hours.map(hour => (
                    <span
                      key={hour}
                      className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-medium"
                    >
                      {hour}:00
                    </span>
                  ))}
                </div>
              </div>

              {stats.busiest_day && (
                <div className="pt-4 border-t border-gray-100">
                  <p className="text-sm text-gray-500 mb-1">Busiest Day</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {stats.busiest_day}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Today's Schedule */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Today's Schedule
          </h3>

          {todaySchedule.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No meetings scheduled today</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todaySchedule.slice(0, 5).map(meeting => (
                <MeetingItem key={meeting.id} meeting={meeting} />
              ))}
              {todaySchedule.length > 5 && (
                <p className="text-sm text-gray-500 text-center pt-2">
                  +{todaySchedule.length - 5} more meetings
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hourly Distribution */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Hourly Usage Pattern
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                  }}
                />
                <Bar dataKey="meetings" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Meetings" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weekly Trend */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Weekly Utilization
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={recentDaily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickFormatter={(v) => `${v}%`}
                  domain={[0, 100]}
                />
                <Tooltip
                  formatter={(value: number) => [`${value}%`, 'Utilization']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="utilization"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Upcoming Schedule */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Upcoming Meetings
        </h3>
        {schedule.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No upcoming meetings</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Subject</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Date</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Time</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Duration</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Organizer</th>
                </tr>
              </thead>
              <tbody>
                {schedule.slice(0, 10).map((meeting, index) => {
                  const start = new Date(meeting.start_time);
                  const end = new Date(meeting.end_time);
                  const duration = (end.getTime() - start.getTime()) / (1000 * 60);

                  return (
                    <tr
                      key={meeting.id}
                      className={index % 2 === 0 ? 'bg-gray-50' : ''}
                    >
                      <td className="py-3 px-4 text-sm font-medium text-gray-900">
                        {meeting.subject}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {start.toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -
                        {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {duration >= 60 ? `${(duration / 60).toFixed(1)}h` : `${duration}m`}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {meeting.organizer || '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config = {
    available: {
      icon: <CheckCircle className="w-4 h-4" />,
      text: 'Available',
      classes: 'bg-green-100 text-green-700'
    },
    busy: {
      icon: <XCircle className="w-4 h-4" />,
      text: 'In Use',
      classes: 'bg-red-100 text-red-700'
    }
  };

  const cfg = config[status as keyof typeof config] ?? {
    icon: null,
    text: status,
    classes: 'bg-gray-100 text-gray-700'
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${cfg.classes}`}>
      {cfg.icon}
      {cfg.text}
    </span>
  );
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 text-gray-500">
        {icon}
        <span className="text-sm">{label}</span>
      </div>
      <span className="text-sm font-medium text-gray-900">{value}</span>
    </div>
  );
}

function StatItem({
  icon,
  label,
  value,
  highlight
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        {icon}
        <span className="text-sm text-gray-600">{label}</span>
      </div>
      <span className={`text-lg font-semibold ${highlight ? 'text-green-600' : 'text-gray-900'}`}>
        {value}
      </span>
    </div>
  );
}

function MeetingItem({ meeting }: { meeting: Meeting }) {
  const start = new Date(meeting.start_time);
  const end = new Date(meeting.end_time);
  const now = new Date();
  const isActive = start <= now && end >= now;

  return (
    <div className={`p-3 rounded-lg border ${isActive ? 'border-primary-200 bg-primary-50' : 'border-gray-100 bg-gray-50'}`}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm font-medium text-gray-900 truncate pr-2">
          {meeting.subject}
        </span>
        {isActive && (
          <span className="text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded-full">
            Now
          </span>
        )}
      </div>
      <div className="text-xs text-gray-500">
        {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -
        {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        {meeting.organizer && ` • ${meeting.organizer}`}
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
        <p className="text-gray-500">Loading room details...</p>
      </div>
    </div>
  );
}
