"""Demo data provider for testing without Azure credentials."""
import random
from datetime import datetime, timedelta
from typing import Optional

from .models import (
    MeetingRoom, Meeting, RoomAvailability, RoomStatus,
    UsageStats, DailyUsage, HourlyUsage, AnalyticsSummary
)


class DemoDataProvider:
    """Provides realistic demo data for the meeting room analyzer."""

    _rooms = [
        MeetingRoom(
            id="room-1",
            name="Innovation Hub",
            email="innovation.hub@demo.com",
            capacity=12,
            building="Main Building",
            floor=3,
            location="San Francisco",
            video_device_name="Poly Studio X50"
        ),
        MeetingRoom(
            id="room-2",
            name="Collaboration Space",
            email="collab.space@demo.com",
            capacity=8,
            building="Main Building",
            floor=2,
            location="San Francisco",
            video_device_name="Logitech Rally"
        ),
        MeetingRoom(
            id="room-3",
            name="Executive Boardroom",
            email="exec.boardroom@demo.com",
            capacity=20,
            building="Tower A",
            floor=10,
            location="San Francisco",
            video_device_name="Cisco Webex Room Kit Pro"
        ),
        MeetingRoom(
            id="room-4",
            name="Focus Room Alpha",
            email="focus.alpha@demo.com",
            capacity=4,
            building="Main Building",
            floor=1,
            location="San Francisco"
        ),
        MeetingRoom(
            id="room-5",
            name="Focus Room Beta",
            email="focus.beta@demo.com",
            capacity=4,
            building="Main Building",
            floor=1,
            location="San Francisco"
        ),
        MeetingRoom(
            id="room-6",
            name="Training Center",
            email="training@demo.com",
            capacity=30,
            building="Tower B",
            floor=5,
            location="San Francisco",
            video_device_name="Microsoft Surface Hub"
        ),
        MeetingRoom(
            id="room-7",
            name="Quiet Zone",
            email="quiet.zone@demo.com",
            capacity=6,
            building="Main Building",
            floor=4,
            location="San Francisco"
        ),
        MeetingRoom(
            id="room-8",
            name="Creative Studio",
            email="creative@demo.com",
            capacity=10,
            building="Tower A",
            floor=7,
            location="San Francisco",
            video_device_name="Samsung Flip"
        ),
    ]

    _meeting_subjects = [
        "Sprint Planning",
        "Product Review",
        "Team Standup",
        "Client Call",
        "Design Workshop",
        "Technical Discussion",
        "1:1 Meeting",
        "All Hands",
        "Project Kickoff",
        "Quarterly Review",
        "Interview",
        "Training Session",
        "Strategy Meeting",
        "Budget Review",
        "Architecture Discussion"
    ]

    _organizers = [
        "Alice Johnson",
        "Bob Smith",
        "Carol Williams",
        "David Brown",
        "Emma Davis",
        "Frank Miller",
        "Grace Wilson",
        "Henry Taylor"
    ]

    @classmethod
    def get_rooms(cls) -> list[MeetingRoom]:
        """Get all demo rooms."""
        return cls._rooms

    @classmethod
    def get_schedule(
        cls,
        room_id: str,
        start_time: datetime,
        end_time: datetime
    ) -> list[Meeting]:
        """Generate realistic meeting schedule."""
        random.seed(hash(room_id) + start_time.day)

        meetings = []
        current = start_time.replace(hour=8, minute=0, second=0, microsecond=0)

        while current < end_time:
            # Skip weekends
            if current.weekday() >= 5:
                current += timedelta(days=1)
                current = current.replace(hour=8)
                continue

            # Generate 3-6 meetings per day
            daily_meetings = random.randint(3, 6)
            day_schedule = []
            hour = 8

            for _ in range(daily_meetings):
                if hour >= 18:
                    break

                # Random gap before meeting (0-2 hours)
                hour += random.randint(0, 2)
                if hour >= 18:
                    break

                # Meeting duration (30 min to 2 hours)
                duration_mins = random.choice([30, 30, 60, 60, 60, 90, 120])

                meeting_start = current.replace(hour=hour, minute=random.choice([0, 30]))
                meeting_end = meeting_start + timedelta(minutes=duration_mins)

                if meeting_end.hour > 18:
                    meeting_end = meeting_end.replace(hour=18, minute=0)

                day_schedule.append(Meeting(
                    id=f"{room_id}-{meeting_start.isoformat()}",
                    subject=random.choice(cls._meeting_subjects),
                    start_time=meeting_start,
                    end_time=meeting_end,
                    organizer=random.choice(cls._organizers),
                    attendee_count=random.randint(2, 10),
                    is_all_day=False,
                    room_id=room_id
                ))

                hour = meeting_end.hour + (1 if meeting_end.minute > 0 else 0)

            meetings.extend(day_schedule)
            current += timedelta(days=1)
            current = current.replace(hour=8)

        return meetings

    @classmethod
    def get_availability(cls, room_id: str) -> RoomAvailability:
        """Get current room availability."""
        room = next((r for r in cls._rooms if r.id == room_id), None)
        if not room:
            return RoomAvailability(
                room_id=room_id,
                room_name="Unknown",
                status=RoomStatus.UNKNOWN
            )

        now = datetime.utcnow()
        schedule = cls.get_schedule(room_id, now, now + timedelta(hours=8))

        current_meeting = None
        next_meeting = None
        status = RoomStatus.AVAILABLE

        for meeting in sorted(schedule, key=lambda m: m.start_time):
            if meeting.start_time <= now <= meeting.end_time:
                current_meeting = meeting
                status = RoomStatus.BUSY
            elif meeting.start_time > now and next_meeting is None:
                next_meeting = meeting
                break

        return RoomAvailability(
            room_id=room.id,
            room_name=room.name,
            status=status,
            current_meeting=current_meeting,
            next_meeting=next_meeting
        )

    @classmethod
    def get_stats(
        cls,
        room_id: str,
        start_date: datetime,
        end_date: datetime
    ) -> UsageStats:
        """Get usage statistics."""
        room = next((r for r in cls._rooms if r.id == room_id), cls._rooms[0])
        schedule = cls.get_schedule(room_id, start_date, end_date)

        total_hours = sum(
            (m.end_time - m.start_time).total_seconds() / 3600
            for m in schedule
        )

        # Calculate work hours in period
        work_days = sum(
            1 for i in range((end_date - start_date).days + 1)
            if (start_date + timedelta(days=i)).weekday() < 5
        )
        total_work_hours = work_days * 9  # 9 work hours per day

        utilization = (total_hours / total_work_hours * 100) if total_work_hours > 0 else 0
        avg_duration = total_hours / len(schedule) if schedule else 0

        # Simulate peak hours based on room type
        if "Focus" in room.name:
            peak_hours = [10, 14, 15]
        elif "Executive" in room.name:
            peak_hours = [9, 11, 14]
        else:
            peak_hours = [9, 10, 14]

        return UsageStats(
            room_id=room.id,
            room_name=room.name,
            total_meetings=len(schedule),
            total_hours=round(total_hours, 2),
            utilization_percentage=round(min(utilization, 100), 2),
            average_meeting_duration=round(avg_duration, 2),
            peak_hours=peak_hours,
            busiest_day="Tuesday"
        )

    @classmethod
    def get_daily_usage(
        cls,
        room_id: str,
        start_date: datetime,
        end_date: datetime
    ) -> list[DailyUsage]:
        """Get daily usage for charts."""
        schedule = cls.get_schedule(room_id, start_date, end_date)

        daily_data = {}
        current = start_date
        while current <= end_date:
            date_str = current.strftime("%Y-%m-%d")
            daily_data[date_str] = {"meetings": 0, "hours": 0.0}
            current += timedelta(days=1)

        for meeting in schedule:
            date_str = meeting.start_time.strftime("%Y-%m-%d")
            if date_str in daily_data:
                daily_data[date_str]["meetings"] += 1
                duration = (meeting.end_time - meeting.start_time).total_seconds() / 3600
                daily_data[date_str]["hours"] += duration

        result = []
        for date_str, data in sorted(daily_data.items()):
            utilization = (data["hours"] / 9 * 100)
            result.append(DailyUsage(
                date=date_str,
                total_meetings=data["meetings"],
                total_hours=round(data["hours"], 2),
                utilization_percentage=round(min(utilization, 100), 2)
            ))

        return result

    @classmethod
    def get_hourly_usage(cls, room_id: str) -> list[HourlyUsage]:
        """Get hourly distribution."""
        random.seed(hash(room_id))

        # Generate realistic hourly distribution
        base_distribution = [
            0, 0, 0, 0, 0, 0, 0, 0,  # 00:00 - 07:00
            15, 45, 60, 55,  # 08:00 - 11:00
            30,  # 12:00 (lunch)
            50, 65, 55, 45, 20,  # 13:00 - 17:00
            5, 0, 0, 0, 0, 0  # 18:00 - 23:00
        ]

        return [
            HourlyUsage(
                hour=hour,
                meeting_count=max(0, count + random.randint(-10, 10)),
                average_duration=round(0.5 + random.random() * 1.5, 2) if count > 0 else 0
            )
            for hour, count in enumerate(base_distribution)
        ]

    @classmethod
    def get_analytics_summary(cls) -> AnalyticsSummary:
        """Get overall analytics summary."""
        rooms = cls._rooms
        availabilities = [cls.get_availability(r.id) for r in rooms]
        rooms_available = sum(1 for a in availabilities if a.status == RoomStatus.AVAILABLE)

        return AnalyticsSummary(
            total_rooms=len(rooms),
            total_meetings=random.randint(150, 250),
            average_utilization=round(45 + random.random() * 20, 2),
            most_used_room="Innovation Hub",
            least_used_room="Quiet Zone",
            total_meeting_hours=round(random.uniform(300, 450), 2),
            rooms_available_now=rooms_available
        )
