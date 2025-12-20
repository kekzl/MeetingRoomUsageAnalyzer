import { useState, useEffect } from 'react';
import {
  Building2,
  Calendar,
  Clock,
  TrendingUp,
  Users,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { api } from '../api';
import type { AnalyticsSummary, RoomAvailability, UsageStats, MeetingRoom } from '../types';

interface DashboardProps {
  onRoomSelect: (room: MeetingRoom) => void;
}

export default function Dashboard({ onRoomSelect }: DashboardProps) {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [availability, setAvailability] = useState<RoomAvailability[]>([]);
  const [stats, setStats] = useState<UsageStats[]>([]);
  const [rooms, setRooms] = useState<MeetingRoom[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [summaryData, availabilityData, statsData, roomsData] = await Promise.all([
          api.getAnalyticsSummary(),
          api.getAllAvailability(),
          api.getAllRoomStats(),
          api.getRooms()
        ]);
        setSummary(summaryData);
        setAvailability(availabilityData);
        setStats(statsData);
        setRooms(roomsData);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <LoadingState />;
  }

  const utilizationData = stats.slice(0, 6).map(s => ({
    name: s.room_name.split(' ')[0],
    utilization: s.utilization_percentage
  }));

  const statusCounts = {
    available: availability.filter(a => a.status === 'available').length,
    busy: availability.filter(a => a.status === 'busy').length,
    other: availability.filter(a => !['available', 'busy'].includes(a.status)).length
  };

  const pieData = [
    { name: 'Available', value: statusCounts.available, color: '#22c55e' },
    { name: 'In Use', value: statusCounts.busy, color: '#ef4444' },
    { name: 'Other', value: statusCounts.other, color: '#f59e0b' }
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
        <p className="text-gray-500 mt-1">Overview of meeting room usage</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Building2 className="w-6 h-6" />}
          label="Total Rooms"
          value={summary?.total_rooms ?? 0}
          color="blue"
        />
        <StatCard
          icon={<Calendar className="w-6 h-6" />}
          label="Total Meetings"
          value={summary?.total_meetings ?? 0}
          subtext="Last 30 days"
          color="purple"
        />
        <StatCard
          icon={<TrendingUp className="w-6 h-6" />}
          label="Avg Utilization"
          value={`${summary?.average_utilization ?? 0}%`}
          color="green"
        />
        <StatCard
          icon={<CheckCircle className="w-6 h-6" />}
          label="Available Now"
          value={summary?.rooms_available_now ?? 0}
          subtext={`of ${summary?.total_rooms ?? 0} rooms`}
          color="teal"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Room Utilization Chart */}
        <div className="lg:col-span-2 card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Room Utilization (Last 30 Days)
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={utilizationData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickFormatter={(v) => `${v}%`}
                  domain={[0, 100]}
                />
                <Tooltip
                  formatter={(value: number) => [`${value.toFixed(1)}%`, 'Utilization']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                  }}
                />
                <Bar dataKey="utilization" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Current Status */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Current Status
          </h3>
          <div className="h-48 mb-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2">
            {pieData.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm text-gray-600">{item.name}</span>
                </div>
                <span className="text-sm font-medium">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Room Availability Grid */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Room Availability
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {availability.map((room) => {
            const fullRoom = rooms.find(r => r.id === room.room_id);
            return (
              <RoomStatusCard
                key={room.room_id}
                availability={room}
                onClick={() => fullRoom && onRoomSelect(fullRoom)}
              />
            );
          })}
        </div>
      </div>

      {/* Top Stats */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              Most Used Room
            </h3>
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-3 rounded-lg">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-xl font-bold text-gray-900">
                  {summary.most_used_room || 'N/A'}
                </p>
                <p className="text-sm text-gray-500">Highest utilization</p>
              </div>
            </div>
          </div>
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              Least Used Room
            </h3>
            <div className="flex items-center gap-3">
              <div className="bg-orange-100 p-3 rounded-lg">
                <AlertCircle className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <p className="text-xl font-bold text-gray-900">
                  {summary.least_used_room || 'N/A'}
                </p>
                <p className="text-sm text-gray-500">Consider repurposing</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  subtext?: string;
  color: 'blue' | 'purple' | 'green' | 'teal' | 'orange';
}

function StatCard({ icon, label, value, subtext, color }: StatCardProps) {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600',
    purple: 'bg-purple-100 text-purple-600',
    green: 'bg-green-100 text-green-600',
    teal: 'bg-teal-100 text-teal-600',
    orange: 'bg-orange-100 text-orange-600'
  };

  return (
    <div className="card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtext && (
            <p className="text-xs text-gray-400 mt-1">{subtext}</p>
          )}
        </div>
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

interface RoomStatusCardProps {
  availability: RoomAvailability;
  onClick: () => void;
}

function RoomStatusCard({ availability, onClick }: RoomStatusCardProps) {
  const statusConfig = {
    available: {
      icon: <CheckCircle className="w-5 h-5" />,
      bg: 'bg-green-50 hover:bg-green-100',
      text: 'text-green-700',
      badge: 'bg-green-100 text-green-700'
    },
    busy: {
      icon: <XCircle className="w-5 h-5" />,
      bg: 'bg-red-50 hover:bg-red-100',
      text: 'text-red-700',
      badge: 'bg-red-100 text-red-700'
    },
    tentative: {
      icon: <AlertCircle className="w-5 h-5" />,
      bg: 'bg-yellow-50 hover:bg-yellow-100',
      text: 'text-yellow-700',
      badge: 'bg-yellow-100 text-yellow-700'
    }
  };

  const config = statusConfig[availability.status as keyof typeof statusConfig] ?? {
    icon: <AlertCircle className="w-5 h-5" />,
    bg: 'bg-gray-50 hover:bg-gray-100',
    text: 'text-gray-700',
    badge: 'bg-gray-100 text-gray-700'
  };

  return (
    <button
      onClick={onClick}
      className={`w-full p-4 rounded-lg border border-gray-100 ${config.bg} transition-colors text-left`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="font-medium text-gray-900 truncate pr-2">
          {availability.room_name}
        </span>
        <span className={config.text}>{config.icon}</span>
      </div>
      <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium capitalize ${config.badge}`}>
        {availability.status}
      </span>
      {availability.current_meeting && (
        <p className="text-xs text-gray-500 mt-2 truncate">
          {availability.current_meeting.subject}
        </p>
      )}
      {!availability.current_meeting && availability.next_meeting && (
        <p className="text-xs text-gray-500 mt-2">
          Next: {new Date(availability.next_meeting.start_time).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
          })}
        </p>
      )}
    </button>
  );
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
        <p className="text-gray-500">Loading dashboard...</p>
      </div>
    </div>
  );
}
