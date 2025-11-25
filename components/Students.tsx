import React, { useState, useRef } from 'react';
import { AppState, Student, ClassGroup } from '../types';
import { generateId, exportStudentsToCSV, parseCSVImport } from '../utils';
import { Search, Plus, Trash2, Edit2, Download, Upload, FileSpreadsheet, Loader2 } from 'lucide-react';

interface Props {
  data: AppState;
  onUpdate: (newData: AppState) => void;
}

export const Students: React.FC<Props> = ({ data, onUpdate }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterClass, setFilterClass] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  
  // State cho import
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);

  // Form State
  const [formData, setFormData] = useState<Partial<Student>>({
      name: '', phone: '', classId: '', notes: ''
  });

  const filteredStudents = data.students.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          student.phone.includes(searchTerm);
    const matchesClass = filterClass === 'all' || student.classId === filterClass;
    return matchesSearch && matchesClass;
  });

  const handleSave = () => {
    if (!formData.name || !formData.classId) {
        alert("Vui lòng nhập tên và chọn lớp học!");
        return;
    }

    let newStudents = [...data.students];
    if (editingStudent) {
        newStudents = newStudents.map(s => s.id === editingStudent.id ? { ...s, ...formData } as Student : s);
    } else {
        newStudents.push({
            id: generateId(),
            joinDate: new Date().toISOString().split('T')[0],
            ...formData
        } as Student);
    }

    onUpdate({ ...data, students: newStudents });
    setIsModalOpen(false);
    setEditingStudent(null);
    setFormData({ name: '', phone: '', classId: '', notes: '' });
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa học sinh này?')) {
        const newStudents = data.students.filter(s => s.id !== id);
        onUpdate({ ...data, students: newStudents });
    }
  };

  const openModal = (student?: Student) => {
      if (student) {
          setEditingStudent(student);
          setFormData(student);
      } else {
          setEditingStudent(null);
          setFormData({ name: '', phone: '', classId: data.classes[0]?.id || '', notes: '' });
      }
      setIsModalOpen(true);
  };

  const handleImportClick = () => {
      fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setIsImporting(true);
      try {
          const importedStudents = await parseCSVImport(file, data.classes);
          if (importedStudents.length > 0) {
              const confirmMsg = `Tìm thấy ${importedStudents.length} học sinh hợp lệ. Bạn có muốn nhập vào hệ thống?`;
              if (window.confirm(confirmMsg)) {
                   onUpdate({
                       ...data,
                       students: [...data.students, ...importedStudents]
                   });
                   alert("Nhập dữ liệu thành công!");
              }
          } else {
              alert("Không tìm thấy dữ liệu hợp lệ hoặc lỗi định dạng file.");
          }
      } catch (error) {
          console.error(error);
          alert("Lỗi khi đọc file. Vui lòng đảm bảo file là CSV đúng định dạng.");
      } finally {
          setIsImporting(false);
          if (fileInputRef.current) fileInputRef.current.value = '';
      }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hidden File Input */}
      <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          className="hidden" 
          accept=".csv,.txt"
      />

      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
            <h2 className="text-2xl font-bold">Danh Sách Học Sinh</h2>
            <p className="text-slate-500 text-sm">Quản lý hồ sơ và thông tin liên lạc</p>
        </div>
        
        <div className="flex flex-wrap gap-2 w-full xl:w-auto">
            <button 
                onClick={() => exportStudentsToCSV(data.students, data.classes)}
                className="flex-1 xl:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 font-medium">
                <FileSpreadsheet size={18} className="text-green-600" /> Xuất Mẫu / Data
            </button>
            
            <button 
                onClick={handleImportClick}
                disabled={isImporting}
                className="flex-1 xl:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 font-medium">
                {isImporting ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} className="text-blue-600" />} 
                Nhập Excel
            </button>
            
            <button 
                onClick={() => openModal()}
                className="flex-1 xl:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-lg shadow-primary-500/30 font-medium">
                <Plus size={18} /> Thêm Mới
            </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm">
        <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
            <input 
                type="text" 
                placeholder="Tìm tên hoặc số điện thoại..." 
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-transparent focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
        </div>
        <div className="md:w-64">
            <select 
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-transparent outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer"
                value={filterClass}
                onChange={(e) => setFilterClass(e.target.value)}
            >
                <option value="all">Tất cả các lớp</option>
                {data.classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 uppercase text-xs font-semibold">
                    <tr>
                        <th className="px-6 py-4">Họ Tên</th>
                        <th className="px-6 py-4">Liên Hệ</th>
                        <th className="px-6 py-4">Lớp Học</th>
                        <th className="px-6 py-4">Ngày Nhập Học</th>
                        <th className="px-6 py-4 text-right">Thao Tác</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {filteredStudents.length > 0 ? filteredStudents.map(student => (
                        <tr key={student.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                            <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100">{student.name}</td>
                            <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{student.phone}</td>
                            <td className="px-6 py-4">
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-100 dark:border-blue-800">
                                    {data.classes.find(c => c.id === student.classId)?.name || 'Chưa xếp lớp'}
                                </span>
                            </td>
                            <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{student.joinDate}</td>
                            <td className="px-6 py-4 text-right flex justify-end gap-2">
                                <button onClick={() => openModal(student)} className="p-2 text-slate-400 hover:text-primary-600 transition-colors bg-slate-100 dark:bg-slate-700/50 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20">
                                    <Edit2 size={16} />
                                </button>
                                <button onClick={() => handleDelete(student.id)} className="p-2 text-slate-400 hover:text-red-600 transition-colors bg-slate-100 dark:bg-slate-700/50 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20">
                                    <Trash2 size={16} />
                                </button>
                            </td>
                        </tr>
                    )) : (
                        <tr>
                            <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                                <div className="flex flex-col items-center justify-center">
                                    <Search size={40} className="text-slate-300 mb-2" />
                                    <p>Không tìm thấy học sinh nào phù hợp.</p>
                                </div>
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-scale-in">
                <div className="p-6 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                    <h3 className="text-xl font-bold">{editingStudent ? 'Sửa Thông Tin' : 'Thêm Học Sinh Mới'}</h3>
                </div>
                <div className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Họ Tên <span className="text-red-500">*</span></label>
                        <input type="text" className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-transparent focus:ring-2 focus:ring-primary-500 outline-none"
                            value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Số Điện Thoại</label>
                        <input type="text" className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-transparent focus:ring-2 focus:ring-primary-500 outline-none"
                            value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Lớp Học <span className="text-red-500">*</span></label>
                        <select className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-transparent focus:ring-2 focus:ring-primary-500 outline-none"
                             value={formData.classId} onChange={e => setFormData({...formData, classId: e.target.value})}>
                            <option value="" disabled>-- Chọn lớp học --</option>
                            {data.classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Ghi Chú</label>
                        <textarea className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-transparent focus:ring-2 focus:ring-primary-500 outline-none"
                            rows={3}
                            value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
                    </div>
                </div>
                <div className="p-6 bg-slate-50 dark:bg-slate-700/30 flex justify-end gap-3">
                    <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg transition-colors font-medium">Hủy</button>
                    <button onClick={handleSave} className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium shadow-lg shadow-primary-500/30">Lưu Thông Tin</button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};