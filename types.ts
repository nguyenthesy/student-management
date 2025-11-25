export interface ClassGroup {
  id: string;
  name: string;
  pricePerSession: number;
  description?: string;
  schedule?: string; // e.g., "Mon, Wed, Fri"
}

export interface Student {
  id: string;
  name: string;
  phone: string;
  classId: string; // Links to ClassGroup
  joinDate: string;
  notes?: string;
}

export interface AttendanceSession {
  id: string;
  classId: string;
  date: string; // ISO Date string YYYY-MM-DD
  studentIds: string[]; // List of students present
}

export interface AppState {
  classes: ClassGroup[];
  students: Student[];
  attendance: AttendanceSession[];
  lastUpdated: number;
}

export interface FilterState {
  year: number;
  month: number;
  classId: string | 'all';
}

export const CONSTANTS = {
  TELEGRAM_TOKEN: '8534051938:AAFgJ4nSFWYLNX4kGbiGPXMmdktHZyhyfQI',
  TELEGRAM_CHAT_ID: '5818740118',
};