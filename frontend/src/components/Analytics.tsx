import { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
  AreaChart,
  Area
} from 'recharts';
import {
  TrendingUp,
  Clock,
  Calendar,
  Building2,
  ChevronDown
} from 'lucide-react';
import { api } from '../api';
import type { UsageStats, HourlyUsage, DailyUsage, AnalyticsSummary } from '../types';

export default function Analytics() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [allStats, setAllStats] = useState<UsageStats[]>([]);
  const [hourlyUsage, setHourlyUsage] = useState<HourlyUsage[]>([]);
  const [dailyUsage, setDailyUsage] = useState<DailyUsage[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [summaryData, statsData] = await Promise.all([
          api.getAnalyticsSummary(),
          api.getAllRoomStats()
        ]);
        setSummary(summaryData);
        setAllStats(statsData);

        if (statsData.length > 0) {
          setSelectedRoom(statsData[0].room_id);
        }
      } catch (error) {
        console.error('Failed to fetch analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    if (!selectedRoom) return;

    const fetchRoomData = async () => {
      try {
        const [hourlyData, dailyData] = await Promise.all([
          api.getRoomHourlyUsage(selectedRoom),
          api.getRoomDailyUsage(selectedRoom)
        ]);
        setHourlyUsage(hourlyData);
        setDailyUsage(dailyData);
      } catch (error) {
        console.error('Failed to fetch room analytics:', error);
      }
    };

    fetchRoomData();
  }, [selectedRoom]);

  if (loading) {
    return <LoadingState />;
  }

  const utilizationData = allStats
    .sort((a, b) => b.utilization_percentage - a.utilization_percentage)
    .map(s => ({
      name: s.room_name.length > 15 ? s.room_name.substring(0, 15) + '...' : s.room_name,
      fullName: s.room_name,
      utilization: s.utilization_percentage,
      meetings: s.total_meetings,
      hours: s.total_hours
    }));

  const hourlyData = hourlyUsage
    .filter(h => h.hour >= 6 && h.hour <= 20)
    .map(h => ({
      hour: `${h.hour}:00`,
      meetings: h.meeting_count,
      duration: h.average_duration
    }));

  const recentDailyData = dailyUsage.slice(-14).map(d => ({
    date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    utilization: d.utilization_percentage,
    meetings: d.total_meetings
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Analytics</h2>
        <p className="text-gray-500 mt-1">
          Detailed usage analytics and insights
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <SummaryCard
          icon={<Building2 className="w-6 h-6" />}
          label="Total Rooms"
          value={summary?.total_rooms ?? 0}
          color="blue"
        />
        <SummaryCard
          icon={<Calendar className="w-6 h-6" />}
          label="Total Meetings"
          value={summary?.total_meetings ?? 0}
          color="purple"
        />
        <SummaryCard
          icon={<Clock className="w-6 h-6" />}
          label="Meeting Hours"
          value={`${(summary?.total_meeting_hours ?? 0).toFixed(0)}h`}
          color="green"
        />
        <SummaryCard
          icon={<TrendingUp className="w-6 h-6" />}
          label="Avg Utilization"
          value={`${summary?.average_utilization ?? 0}%`}
          color="orange"
        />
      </div>

      {/* Room Comparison */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Room Utilization Comparison
        </h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={utilizationData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                type="number"
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 12 }}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={120}
                tick={{ fontSize: 12 }}
              />
              <Tooltip
                formatter={(value: number, name: string) => {
                  if (name === 'utilization') return [`${value.toFixed(1)}%`, 'Utilization'];
                  return [value, name];
                }}
                labelFormatter={(label, payload) => {
                  if (payload && payload[0]) {
                    return payload[0].payload.fullName;
                  }
                  return label;
                }}
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                }}
              />
              <Bar dataKey="utilization" fill="#3b82f6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Room Selector */}
      <div className="flex items-center gap-4">
        <label className="text-sm font-medium text-gray-700">
          Detailed Analytics for:
        </label>
        <div className="relative">
          <select
            value={selectedRoom}
            onChange={(e) => setSelectedRoom(e.target.value)}
            className="appearance-none bg-white border border-gray-200 rounded-lg px-4 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            {allStats.map(stat => (
              <option key={stat.room_id} value={stat.room_id}>
                {stat.room_name}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hourly Distribution */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Hourly Distribution
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyData}>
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
                <Area
                  type="monotone"
                  dataKey="meetings"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.2}
                  name="Meetings"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily Trend */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Daily Utilization Trend
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={recentDailyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickFormatter={(v) => `${v}%`}
                  domain={[0, 100]}
                />
                <Tooltip
                  formatter={(value: number, name: string) => {
                    if (name === 'utilization') return [`${value}%`, 'Utilization'];
                    return [value, 'Meetings'];
                  }}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="utilization"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  name="Utilization %"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Room Stats Table */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Room Statistics Summary
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                  Room
                </th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">
                  Meetings
                </th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">
                  Hours
                </th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">
                  Avg Duration
                </th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">
                  Utilization
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                  Peak Hours
                </th>
              </tr>
            </thead>
            <tbody>
              {allStats.map((stat, index) => (
                <tr
                  key={stat.room_id}
                  className={index % 2 === 0 ? 'bg-gray-50' : ''}
                >
                  <td className="py-3 px-4 text-sm font-medium text-gray-900">
                    {stat.room_name}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600 text-right">
                    {stat.total_meetings}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600 text-right">
                    {stat.total_hours.toFixed(1)}h
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600 text-right">
                    {stat.average_meeting_duration.toFixed(1)}h
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                      stat.utilization_percentage >= 70
                        ? 'bg-green-100 text-green-700'
                        : stat.utilization_percentage >= 40
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {stat.utilization_percentage}%
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">
                    {stat.peak_hours.map(h => `${h}:00`).join(', ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface SummaryCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: 'blue' | 'purple' | 'green' | 'orange';
}

function SummaryCard({ icon, label, value, color }: SummaryCardProps) {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600',
    purple: 'bg-purple-100 text-purple-600',
    green: 'bg-green-100 text-green-600',
    orange: 'bg-orange-100 text-orange-600'
  };

  return (
    <div className="card">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
        <p className="text-gray-500">Loading analytics...</p>
      </div>
    </div>
  );
}
