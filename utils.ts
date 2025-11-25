import { AppState, Student, ClassGroup } from './types';

export const generateId = () => Math.random().toString(36).substr(2, 9);

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
};

// Định dạng ngày hiển thị ngắn gọn (DD/MM)
export const formatDateShort = (isoDate: string) => {
    if (!isoDate) return '';
    const [y, m, d] = isoDate.split('-');
    return `${d}/${m}`;
};

export const downloadCSV = (content: string, filename: string) => {
  // Thêm BOM (\uFEFF) để Excel nhận diện đúng tiếng Việt UTF-8
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportStudentsToCSV = (students: Student[], classes: ClassGroup[]) => {
  // Header chuẩn để người dùng có thể import lại được
  const headers = ['Họ Tên', 'Số Điện Thoại', 'Tên Lớp', 'Ngày Nhập Học (YYYY-MM-DD)', 'Ghi Chú'];
  
  const rows = students.map(s => {
    const className = classes.find(c => c.id === s.classId)?.name || '';
    // Xử lý dữ liệu để tránh lỗi CSV (escape dấu phẩy, xuống dòng)
    const clean = (text: string) => `"${(text || '').replace(/"/g, '""')}"`;
    
    return [
        clean(s.name),
        clean(s.phone),
        clean(className),
        clean(s.joinDate),
        clean(s.notes || '')
    ];
  });
  
  const csvContent = [
    headers.join(','),
    ...rows.map(r => r.join(','))
  ].join('\n');
  
  downloadCSV(csvContent, 'danh_sach_hoc_sinh_mau.csv');
};

export const parseCSVImport = async (file: File, classes: ClassGroup[]): Promise<Student[]> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const text = e.target?.result as string;
                const lines = text.split(/\r\n|\n/);
                // Bỏ dòng tiêu đề, bắt đầu từ dòng 2
                const result: Student[] = [];
                
                // Logic tìm classId từ tên lớp trong file
                const getClassIdByName = (name: string) => {
                    const cleanName = name.trim().toLowerCase();
                    const found = classes.find(c => c.name.toLowerCase() === cleanName);
                    return found ? found.id : '';
                };

                for(let i = 1; i < lines.length; i++) {
                    const line = lines[i].trim();
                    if (!line) continue;
                    
                    // Regex để split CSV an toàn (bỏ qua dấu phẩy trong ngoặc kép)
                    const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g);
                    if (matches) {
                        const cols = matches.map(c => c.replace(/^"|"$/g, '').replace(/""/g, '"').trim());
                        
                        // Mapping theo thứ tự headers: Name, Phone, ClassName, JoinDate, Notes
                        // Nếu file thiếu cột, sẽ fallback về rỗng
                        if (cols[0]) { // Phải có tên mới import
                            result.push({
                                id: generateId(),
                                name: cols[0],
                                phone: cols[1] || '',
                                classId: getClassIdByName(cols[2] || '') || (classes[0]?.id || ''), // Default về lớp đầu tiên nếu ko tìm thấy
                                joinDate: cols[3] || new Date().toISOString().split('T')[0],
                                notes: cols[4] || ''
                            });
                        }
                    }
                }
                resolve(result);
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = (err) => reject(err);
        reader.readAsText(file);
    });
};