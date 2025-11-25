import React, { useState, useMemo } from 'react';
import { AppState, ClassGroup, AttendanceSession } from '../types';
import { generateId, formatCurrency, formatDateShort } from '../utils';
import { Plus, Trash2, Calendar, Check, X, Users, ChevronLeft, ChevronRight, Settings } from 'lucide-react';

interface Props {
  data: AppState;
  onUpdate: (newData: AppState) => void;
}

export const Classes: React.FC<Props> = ({ data, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<'manage' | 'attendance'>('attendance');
  const [selectedClassId, setSelectedClassId] = useState<string>(data.classes[0]?.id || '');
  
  // State cho bộ lọc thời gian
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  
  // State thêm buổi học mới
  const [isAddingSession, setIsAddingSession] = useState(false);
  const [newSessionDate, setNewSessionDate] = useState('');

  // State cấu hình lớp
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [classForm, setClassForm] = useState<Partial<ClassGroup>>({ name: '', pricePerSession: 0, schedule: '' });

  const currentClass = data.classes.find(c => c.id === selectedClassId);
  const studentsInClass = useMemo(() => 
    data.students.filter(s => s.classId === selectedClassId).sort((a,b) => a.name.localeCompare(b.name)),
  [data.students, selectedClassId]);

  // Lấy danh sách các buổi học trong tháng/năm đã chọn của lớp này
  const sessionsInMonth = useMemo(() => {
    return data.attendance
        .filter(a => {
            const d = new Date(a.date);
            return a.classId === selectedClassId && 
                   d.getMonth() + 1 === selectedMonth && 
                   d.getFullYear() === selectedYear;
        })
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [data.attendance, selectedClassId, selectedMonth, selectedYear]);

  // Xử lý thêm cột ngày mới
  const handleAddSession = () => {
      if (!newSessionDate) return;
      
      // Check trùng
      const exists = data.attendance.some(a => a.classId === selectedClassId && a.date === newSessionDate);
      if (exists) {
          alert("Ngày này đã có trong danh sách!");
          return;
      }

      const newSession: AttendanceSession = {
          id: generateId(),
          classId: selectedClassId,
          date: newSessionDate,
          studentIds: [] // Mặc định chưa ai đi học, hoặc có thể auto-fill tùy nhu cầu
      };

      onUpdate({
          ...data,
          attendance: [...data.attendance, newSession]
      });
      setIsAddingSession(false);
      setNewSessionDate('');
  };

  // Xử lý xóa cột ngày
  const handleDeleteSession = (sessionId: string) => {
      if (confirm('Bạn muốn xóa toàn bộ dữ liệu điểm danh của ngày này?')) {
          onUpdate({
              ...data,
              attendance: data.attendance.filter(a => a.id !== sessionId)
          });
      }
  };

  // Toggle điểm danh (Ô checkbox trong ma trận)
  const toggleAttendance = (sessionId: string, studentId: string) => {
      const session = data.attendance.find(a => a.id === sessionId);
      if (!session) return;

      let newStudentIds = [...session.studentIds];
      if (newStudentIds.includes(studentId)) {
          newStudentIds = newStudentIds.filter(id => id !== studentId);
      } else {
          newStudentIds.push(studentId);
      }

      const updatedSession = { ...session, studentIds: newStudentIds };
      const otherSessions = data.attendance.filter(a => a.id !== sessionId);
      
      onUpdate({
          ...data,
          attendance: [...otherSessions, updatedSession]
      });
  };

  // Tính toán tổng tiền của 1 học sinh trong tháng hiện tại
  const calculateStudentTotal = (studentId: string) => {
      let count = 0;
      sessionsInMonth.forEach(session => {
          if (session.studentIds.includes(studentId)) count++;
      });
      return count * (currentClass?.pricePerSession || 0);
  };

  // Logic Quản lý lớp học (Giữ nguyên hoặc tối ưu nhẹ)
  const handleSaveClass = () => {
      if (!classForm.name || !classForm.pricePerSession) return;
      const newClass: ClassGroup = {
          id: generateId(),
          name: classForm.name!,
          pricePerSession: Number(classForm.pricePerSession),
          schedule: classForm.schedule,
          description: classForm.description
      };
      onUpdate({ ...data, classes: [...data.classes, newClass] });
      setIsClassModalOpen(false);
      setClassForm({ name: '', pricePerSession: 0, schedule: '' });
      if (data.classes.length === 0) setSelectedClassId(newClass.id);
  };

  const handleDeleteClass = (id: string) => {
    if (confirm('Xóa lớp học sẽ không xóa học sinh nhưng sẽ ảnh hưởng đến báo cáo. Tiếp tục?')) {
        onUpdate({ ...data, classes: data.classes.filter(c => c.id !== id) });
        if (selectedClassId === id) setSelectedClassId('');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <h2 className="text-2xl font-bold">Lớp Học & Điểm Danh</h2>
            <div className="bg-white dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700 flex shadow-sm">
                <button 
                    onClick={() => setActiveTab('attendance')}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'attendance' ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    Sổ Điểm Danh
                </button>
                <button 
                    onClick={() => setActiveTab('manage')}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'manage' ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    Quản Lý Lớp
                </button>
            </div>
       </div>

       {/* Toolbar Chung */}
       <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col md:flex-row gap-4 items-end md:items-center">
           <div className="flex-1 w-full">
               <label className="text-xs text-slate-500 uppercase font-semibold mb-1 block">Chọn Lớp Đang Dạy</label>
               <select 
                   value={selectedClassId} 
                   onChange={(e) => setSelectedClassId(e.target.value)}
                   className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 outline-none focus:ring-2 focus:ring-primary-500"
               >
                   <option value="" disabled>-- Chọn lớp học --</option>
                   {data.classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
               </select>
           </div>
           
           {activeTab === 'attendance' && (
               <>
                <div className="w-full md:w-32">
                        <label className="text-xs text-slate-500 uppercase font-semibold mb-1 block">Tháng</label>
                        <select 
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(Number(e.target.value))}
                            className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 outline-none focus:ring-2 focus:ring-primary-500"
                        >
                            {Array.from({length: 12}, (_, i) => i + 1).map(m => (
                                <option key={m} value={m}>Tháng {m}</option>
                            ))}
                        </select>
                </div>
                <div className="w-full md:w-32">
                        <label className="text-xs text-slate-500 uppercase font-semibold mb-1 block">Năm</label>
                        <select 
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(Number(e.target.value))}
                            className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 outline-none focus:ring-2 focus:ring-primary-500"
                        >
                            {[selectedYear - 1, selectedYear, selectedYear + 1].map(y => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
                </div>
               </>
           )}
       </div>

       {activeTab === 'attendance' ? (
           <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden flex flex-col h-[600px]">
                {!selectedClassId ? (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                        <Users size={48} className="mb-4 opacity-20" />
                        <p>Vui lòng chọn lớp học để xem sổ điểm danh</p>
                    </div>
                ) : (
                    <>
                    {/* Header Sổ */}
                    <div className="p-4 bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center flex-wrap gap-4">
                        <div>
                            <h3 className="font-bold text-lg">{currentClass?.name}</h3>
                            <p className="text-sm text-slate-500">
                                Đơn giá: <span className="text-green-600 font-semibold">{formatCurrency(currentClass?.pricePerSession || 0)}/buổi</span>
                            </p>
                        </div>
                        
                        {/* Nút thêm buổi học */}
                        <div className="flex items-center gap-2">
                            {isAddingSession ? (
                                <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-1 rounded-lg border border-primary-200 shadow-sm animate-scale-in">
                                    <input 
                                        type="date" 
                                        className="p-1 rounded bg-transparent outline-none text-sm"
                                        value={newSessionDate}
                                        onChange={(e) => setNewSessionDate(e.target.value)}
                                    />
                                    <button onClick={handleAddSession} className="p-1 bg-primary-500 text-white rounded hover:bg-primary-600"><Check size={16}/></button>
                                    <button onClick={() => setIsAddingSession(false)} className="p-1 text-slate-400 hover:text-red-500"><X size={16}/></button>
                                </div>
                            ) : (
                                <button 
                                    onClick={() => { setIsAddingSession(true); setNewSessionDate(new Date().toISOString().split('T')[0]); }}
                                    className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-lg shadow-primary-500/20"
                                >
                                    <Plus size={18} /> Thêm Buổi Học
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Matrix View Scrollable */}
                    <div className="flex-1 overflow-auto relative">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-slate-50 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 uppercase text-xs font-semibold sticky top-0 z-20 shadow-sm">
                                <tr>
                                    <th className="px-4 py-4 min-w-[50px] sticky left-0 z-30 bg-slate-50 dark:bg-slate-800 border-b dark:border-slate-700 text-center">#</th>
                                    <th className="px-4 py-4 min-w-[200px] sticky left-[50px] z-30 bg-slate-50 dark:bg-slate-800 border-b border-r dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">Học Sinh</th>
                                    
                                    {/* Cột các ngày dạy */}
                                    {sessionsInMonth.map(session => (
                                        <th key={session.id} className="px-2 py-2 min-w-[100px] text-center border-b border-r border-slate-100 dark:border-slate-700 group relative">
                                            <div className="flex flex-col items-center">
                                                <span className="text-primary-600 dark:text-primary-400 font-bold">{formatDateShort(session.date)}</span>
                                                <span className="text-[10px] text-slate-400 font-normal">{session.date}</span>
                                            </div>
                                            <button 
                                                onClick={() => handleDeleteSession(session.id)}
                                                className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-1 text-slate-300 hover:text-red-500 transition-all"
                                                title="Xóa buổi này"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        </th>
                                    ))}
                                    
                                    <th className="px-4 py-4 min-w-[120px] text-right sticky right-0 z-20 bg-slate-50 dark:bg-slate-800 border-b border-l dark:border-slate-700 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">Tổng Tiền</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                {studentsInClass.map((student, idx) => {
                                    return (
                                        <tr key={student.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                                            <td className="px-4 py-3 text-center text-slate-400 sticky left-0 bg-white dark:bg-slate-800 z-10">{idx + 1}</td>
                                            <td className="px-4 py-3 font-medium sticky left-[50px] bg-white dark:bg-slate-800 z-10 border-r border-slate-100 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                                                {student.name}
                                                <div className="text-xs text-slate-400 font-normal">{student.phone}</div>
                                            </td>

                                            {/* Các ô checkbox điểm danh */}
                                            {sessionsInMonth.map(session => {
                                                const isPresent = session.studentIds.includes(student.id);
                                                return (
                                                    <td key={session.id} className="px-2 py-3 text-center border-r border-slate-100 dark:border-slate-700">
                                                        <button 
                                                            onClick={() => toggleAttendance(session.id, student.id)}
                                                            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all mx-auto ${
                                                                isPresent 
                                                                ? 'bg-green-500 text-white shadow-md shadow-green-500/30 transform scale-105' 
                                                                : 'bg-slate-100 dark:bg-slate-700 text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                                                            }`}
                                                        >
                                                            {isPresent && <Check size={16} strokeWidth={3} />}
                                                        </button>
                                                    </td>
                                                );
                                            })}

                                            <td className="px-4 py-3 text-right font-mono text-primary-600 dark:text-primary-400 font-bold sticky right-0 bg-white dark:bg-slate-800 z-10 border-l border-slate-100 dark:border-slate-700 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                                                {formatCurrency(calculateStudentTotal(student.id))}
                                            </td>
                                        </tr>
                                    );
                                })}
                                {studentsInClass.length === 0 && (
                                    <tr>
                                        <td colSpan={sessionsInMonth.length + 3} className="p-10 text-center text-slate-500">
                                            Lớp này chưa có học sinh nào. Hãy thêm học sinh bên tab "Học Sinh".
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    </>
                )}
           </div>
       ) : (
           // Giao diện Quản Lý Lớp (Giữ nguyên cấu trúc cũ nhưng clean hơn)
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
                <div 
                    onClick={() => setIsClassModalOpen(true)}
                    className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-2xl p-6 flex flex-col items-center justify-center text-slate-400 hover:text-primary-500 hover:border-primary-500 cursor-pointer transition-all min-h-[220px] group"
                >
                    <div className="p-4 rounded-full bg-slate-50 dark:bg-slate-800 group-hover:bg-primary-50 dark:group-hover:bg-primary-900/20 transition-colors">
                         <Plus size={32} />
                    </div>
                    <span className="mt-4 font-medium">Tạo Lớp Mới</span>
                </div>
                {data.classes.map(c => (
                    <div key={c.id} className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 relative group hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-4">
                            <div className="bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 p-3 rounded-xl">
                                <Calendar size={24} />
                            </div>
                            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => handleDeleteClass(c.id)} className="p-2 bg-red-50 text-red-500 rounded-lg hover:bg-red-100">
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                        <h3 className="text-xl font-bold mb-1 text-slate-800 dark:text-slate-100">{c.name}</h3>
                        <p className="text-2xl font-bold text-primary-600 mb-2">{formatCurrency(c.pricePerSession)}<span className="text-sm text-slate-400 font-normal">/buổi</span></p>
                        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mb-4 bg-slate-50 dark:bg-slate-700/30 p-2 rounded-lg">
                            <Calendar size={14} />
                            {c.schedule || 'Chưa có lịch cố định'}
                        </div>
                        <div className="flex items-center justify-between text-sm text-slate-400 pt-4 border-t border-slate-100 dark:border-slate-700">
                            <span className="flex items-center gap-1">
                                <Users size={14} />
                                {data.students.filter(s => s.classId === c.id).length} học sinh
                            </span>
                        </div>
                    </div>
                ))}
           </div>
       )}

       {/* Modal Tạo Lớp */}
       {isClassModalOpen && (
           <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
               <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md p-6 animate-scale-in">
                   <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                       <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-lg text-primary-600">
                           <Settings size={20} />
                       </div>
                       Thêm Lớp Mới
                   </h3>
                   <div className="space-y-4">
                       <div>
                           <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tên Lớp</label>
                           <input 
                               placeholder="VD: Toán 12A - Thầy Nam" 
                               className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-transparent outline-none focus:ring-2 focus:ring-primary-500"
                               value={classForm.name}
                               onChange={e => setClassForm({...classForm, name: e.target.value})}
                           />
                       </div>
                       <div>
                           <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Học Phí / Buổi</label>
                           <input 
                               type="number"
                               placeholder="VD: 50000" 
                               className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-transparent outline-none focus:ring-2 focus:ring-primary-500"
                               value={classForm.pricePerSession || ''}
                               onChange={e => setClassForm({...classForm, pricePerSession: Number(e.target.value)})}
                           />
                       </div>
                       <div>
                           <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Lịch Học (Ghi chú)</label>
                           <input 
                               placeholder="VD: Thứ 2, Thứ 4 (19h30)" 
                               className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-transparent outline-none focus:ring-2 focus:ring-primary-500"
                               value={classForm.schedule}
                               onChange={e => setClassForm({...classForm, schedule: e.target.value})}
                           />
                       </div>
                   </div>
                   <div className="flex justify-end gap-3 mt-8">
                        <button onClick={() => setIsClassModalOpen(false)} className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg font-medium">Hủy</button>
                        <button onClick={handleSaveClass} className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 shadow-lg shadow-primary-500/30 font-medium transition-transform hover:-translate-y-0.5">Tạo Lớp</button>
                   </div>
               </div>
           </div>
       )}
    </div>
  );
};