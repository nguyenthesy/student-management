import React, { useMemo, useState } from 'react';
import { AppState } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { formatCurrency } from '../utils';
import { Users, BookOpen, DollarSign, TrendingUp, Filter, Calendar } from 'lucide-react';

interface Props {
  data: AppState;
}

export const Dashboard: React.FC<Props> = ({ data }) => {
  const currentYear = new Date().getFullYear();
  
  // States cho bộ lọc
  const [filterClass, setFilterClass] = useState<string>('all');
  const [filterYear, setFilterYear] = useState<string>(currentYear.toString());
  const [filterMonth, setFilterMonth] = useState<string>('all');

  // Lấy danh sách năm có dữ liệu
  const availableYears = useMemo(() => {
    const years = new Set<number>();
    years.add(currentYear);
    data.attendance.forEach(a => years.add(new Date(a.date).getFullYear()));
    return Array.from(years).sort((a, b) => b - a);
  }, [data.attendance, currentYear]);

  // Logic tính toán chính
  const dashboardData = useMemo(() => {
    // 1. Lọc danh sách điểm danh theo tiêu chí
    const filteredAttendance = data.attendance.filter(session => {
        const d = new Date(session.date);
        const matchClass = filterClass === 'all' || session.classId === filterClass;
        const matchYear = filterYear === 'all' || d.getFullYear() === parseInt(filterYear);
        const matchMonth = filterMonth === 'all' || (d.getMonth() + 1) === parseInt(filterMonth);
        return matchClass && matchYear && matchMonth;
    });

    // 2. Tính tổng doanh thu & số buổi dạy từ danh sách đã lọc
    let totalRevenue = 0;
    let totalSessions = filteredAttendance.length;

    filteredAttendance.forEach(session => {
        const classGroup = data.classes.find(c => c.id === session.classId);
        if (classGroup) {
            totalRevenue += session.studentIds.length * classGroup.pricePerSession;
        }
    });

    // 3. Tính tổng học sinh (Nếu chọn lớp cụ thể -> đếm hs lớp đó, nếu All -> đếm tất cả)
    let activeStudentsCount = 0;
    if (filterClass === 'all') {
        activeStudentsCount = data.students.length;
    } else {
        activeStudentsCount = data.students.filter(s => s.classId === filterClass).length;
    }

    // 4. Chuẩn bị dữ liệu cho biểu đồ (Chart Data)
    // Logic: 
    // - Nếu chọn cụ thể Tháng -> Chart theo Ngày (1-31)
    // - Nếu chọn cụ thể Năm (Tháng = All) -> Chart theo Tháng (1-12)
    // - Nếu Năm = All -> Chart theo Năm
    
    let chartData: { name: string, value: number, fullDate?: string }[] = [];

    if (filterMonth !== 'all' && filterYear !== 'all') {
        // VIEW: Theo NGÀY trong tháng
        const daysInMonth = new Date(parseInt(filterYear), parseInt(filterMonth), 0).getDate();
        const dailyData: Record<number, number> = {};
        
        filteredAttendance.forEach(session => {
             const d = new Date(session.date);
             const day = d.getDate();
             const classGroup = data.classes.find(c => c.id === session.classId);
             if(classGroup) {
                 dailyData[day] = (dailyData[day] || 0) + (session.studentIds.length * classGroup.pricePerSession);
             }
        });

        for (let i = 1; i <= daysInMonth; i++) {
            chartData.push({ name: `${i}`, value: dailyData[i] || 0 });
        }

    } else if (filterYear !== 'all') {
        // VIEW: Theo THÁNG trong năm
        const monthlyData: Record<number, number> = {};
        filteredAttendance.forEach(session => {
            const d = new Date(session.date);
            const m = d.getMonth() + 1;
            const classGroup = data.classes.find(c => c.id === session.classId);
            if(classGroup) {
                monthlyData[m] = (monthlyData[m] || 0) + (session.studentIds.length * classGroup.pricePerSession);
            }
        });

        for (let i = 1; i <= 12; i++) {
            chartData.push({ name: `T${i}`, value: monthlyData[i] || 0 });
        }

    } else {
        // VIEW: Theo NĂM
        const yearlyData: Record<number, number> = {};
        filteredAttendance.forEach(session => {
            const y = new Date(session.date).getFullYear();
            const classGroup = data.classes.find(c => c.id === session.classId);
            if(classGroup) {
                yearlyData[y] = (yearlyData[y] || 0) + (session.studentIds.length * classGroup.pricePerSession);
            }
        });

        availableYears.forEach(y => {
            chartData.push({ name: `${y}`, value: yearlyData[y] || 0 });
        });
        // Sort lại cho biểu đồ năm tăng dần
        chartData.sort((a,b) => parseInt(a.name) - parseInt(b.name));
    }

    return { totalRevenue, totalSessions, activeStudentsCount, chartData };
  }, [data, filterClass, filterYear, filterMonth, availableYears]);

  // Tiêu đề biểu đồ động
  const chartTitle = useMemo(() => {
      if (filterMonth !== 'all') return `Doanh Thu Tháng ${filterMonth}/${filterYear}`;
      if (filterYear !== 'all') return `Doanh Thu Năm ${filterYear}`;
      return `Tổng Doanh Thu Các Năm`;
  }, [filterMonth, filterYear]);

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Filters Bar */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex items-center gap-2 text-slate-500 font-medium">
              <Filter size={20} />
              <span>Bộ Lọc Thống Kê:</span>
          </div>
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
              {/* Filter Class */}
              <select 
                  value={filterClass}
                  onChange={(e) => setFilterClass(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 outline-none focus:ring-2 focus:ring-primary-500 text-sm"
              >
                  <option value="all">Tất cả lớp học</option>
                  {data.classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>

              {/* Filter Year */}
              <select 
                   value={filterYear}
                   onChange={(e) => {
                       setFilterYear(e.target.value);
                       // Nếu chọn All Year thì reset Month về all
                       if(e.target.value === 'all') setFilterMonth('all');
                   }}
                   className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 outline-none focus:ring-2 focus:ring-primary-500 text-sm"
              >
                  <option value="all">Tất cả năm</option>
                  {availableYears.map(y => <option key={y} value={y}>Năm {y}</option>)}
              </select>

              {/* Filter Month */}
              <select 
                   value={filterMonth}
                   disabled={filterYear === 'all'}
                   onChange={(e) => setFilterMonth(e.target.value)}
                   className={`px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 outline-none focus:ring-2 focus:ring-primary-500 text-sm ${filterYear === 'all' ? 'bg-slate-100 dark:bg-slate-800 opacity-50 cursor-not-allowed' : 'bg-slate-50 dark:bg-slate-900'}`}
              >
                  <option value="all">Cả năm</option>
                  {Array.from({length: 12}, (_, i) => i + 1).map(m => (
                      <option key={m} value={m}>Tháng {m}</option>
                  ))}
              </select>
          </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex items-center space-x-4">
          <div className="p-4 bg-blue-50 dark:bg-blue-900/30 rounded-full text-blue-600 dark:text-blue-400">
            <Users size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">Học Sinh (Theo lọc)</p>
            <h3 className="text-2xl font-bold">{dashboardData.activeStudentsCount}</h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex items-center space-x-4">
           <div className="p-4 bg-purple-50 dark:bg-purple-900/30 rounded-full text-purple-600 dark:text-purple-400">
            <Calendar size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">Số Buổi Dạy</p>
            <h3 className="text-2xl font-bold">{dashboardData.totalSessions}</h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex items-center space-x-4">
           <div className="p-4 bg-green-50 dark:bg-green-900/30 rounded-full text-green-600 dark:text-green-400">
            <DollarSign size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">Doanh Thu (Theo lọc)</p>
            <h3 className="text-2xl font-bold">{formatCurrency(dashboardData.totalRevenue)}</h3>
          </div>
        </div>
      </div>

      {/* Dynamic Chart */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
        <h3 className="text-lg font-semibold mb-6 flex items-center">
            <TrendingUp size={20} className="mr-2 text-primary-500" />
            {chartTitle}
        </h3>
        <div className="h-80 w-full">
            {dashboardData.chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashboardData.chartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                    <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis 
                        stroke="#888888" 
                        fontSize={12} 
                        tickLine={false} 
                        axisLine={false}
                        tickFormatter={(value) => `${value / 1000}k`}
                    />
                    <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        formatter={(value: number) => [formatCurrency(value), 'Doanh thu']}
                        labelFormatter={(label) => {
                            if (filterMonth !== 'all') return `Ngày ${label}`;
                            if (filterYear !== 'all') return `Tháng ${label.replace('T', '')}`;
                            return `Năm ${label}`;
                        }}
                    />
                    <Bar dataKey="value" fill="#0ea5e9" radius={[4, 4, 0, 0]} animationDuration={1000} />
                    </BarChart>
                </ResponsiveContainer>
            ) : (
                <div className="flex items-center justify-center h-full text-slate-400 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                    Chưa có dữ liệu cho bộ lọc này
                </div>
            )}
        </div>
      </div>
    </div>
  );
};