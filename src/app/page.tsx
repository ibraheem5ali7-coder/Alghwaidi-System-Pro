"use client";

import React, { useEffect,状态 } from 'react';
import { supabase } from '@/lib/supabase';
import { QRCodeSVG } from 'qrcode.react';
import { Activity, PlusCircle, Calendar, Settings2, Trash2, MapPin, Monitor, CheckCircle2, X, BarChart3, Zap, ShieldAlert, Printer, Clock, AlertTriangle, Wrench, UploadCloud, FileText, Loader2 } from 'lucide-react';



export default function MedicalDashboard() {

    // -------------------------------------------------------------------------
    // 1. تعريف المتغيرات وحالات الصفحة (State Management)
    // -------------------------------------------------------------------------


    // متغيرات لتخزين البيانات القادمة من قاعدة البيانات
    const [devices, setDevices] = useState<any[]>([]); // قائمة الأجهزة
    const [requests, setRequests] = useState<any[]>([]); // قائمة بلاغات الطوارئ


    // متغيرات التحكم في واجهة المستخدم (UI Controls)
    const [loading, setLoading] = useState(true); // حالة التحميل العامة
    const [isModalOpen, setIsModalOpen] = useState(false); // هل نافذة الإضافة مفتوحة؟
    const [editingId, setEditingId] = useState<string | null>(null); // معرف الجهاز الذي يتم تعديله حالياً
    const [processing, setProcessing] = useState(false); // حالة معالجة حفظ البيانات
    const [isUploading, setIsUploading] = useState(false); // حالة رفع ملف الـ PDF


    // متغيرات حقول إدخال البيانات (Form Fields)
    const [name_of_device, setName] = useState(''); // اسم الجهاز
    const [serial_number, setSerial] = useState(''); // الرقم التسلسلي
    const [model, setModel] = useState(''); // موديل الجهاز
    const [department, setDepartment] = useState(''); // القسم أو المكان
    const [Status_of_Device, setStatus] = useState('نشط'); // حالة العمل
    const [last_maintenance, setLastMaintenance] = useState(''); // تاريخ آخر صيانة
    const [service_entry_date, setServiceEntry] = useState(''); // تاريخ دخول الخدمة
    const [periodic_maintenance, setPeriodic] = useState(''); // الصيانة الدورية
    const [catalog_url, setCatalogUrl] = useState(''); // رابط ملف الكتالوج السحابي




    // -------------------------------------------------------------------------
    // 2. دوال التشغيل التلقائي عند فتح الصفحة (Lifecycle Hooks)
    // -------------------------------------------------------------------------


    useEffect(() => {
        // تشغيل جلب البيانات فور فتح الصفحة
        fetchDevices();
        fetchEmergencyRequests();

        // تحديث بلاغات الطوارئ تلقائياً كل دقيقة (60000 مللي ثانية)
        const interval = setInterval(fetchEmergencyRequests, 60000);
        return () => clearInterval(interval);
    }, []);




    // -------------------------------------------------------------------------
    // 3. دوال جلب البيانات من قاعدة البيانات (Data Fetching Functions)
    // -------------------------------------------------------------------------


    // دالة لجلب قائمة جميع الأجهزة الطبية من جدول Devices
    async function fetchDevices() {
        setLoading(true);
        const { data } = await supabase.from('Devices').select('*').order('created_at', { ascending: false });
        if (data) setDevices(data);
        setLoading(false);
    }



    // دالة لجلب بلاغات الصيانة التي لم يتم إصلاحها بعد (Pending)
    async function fetchEmergencyRequests() {
        const { data } = await supabase
            .from('maintenance_requests')
            .select('*')
            .eq('status', 'Pending')
            .order('request_date', { ascending: false });

        if (data) setRequests(data);
    }




    // -------------------------------------------------------------------------
    // 4. دالة الرفع السحابي للملفات (Cloud Storage Functions)
    // -------------------------------------------------------------------------


    // هذه الدالة مسؤولة عن رفع ملفات الـ PDF إلى مخزن Supabase (Bucket)
    async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `${fileName}`;

        try {
            // تنفيذ عملية الرفع إلى الدلو المسمى device-catalogs
            const { error: uploadError } = await supabase.storage
                .from('device-catalogs')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            // بعد الرفع بنجاح، نقوم بجلب الرابط العلني للملف
            const { data: { publicUrl } } = supabase.storage
                .from('device-catalogs')
                .getPublicUrl(filePath);

            setCatalogUrl(publicUrl); // حفظ الرابط في المتغير لاستخدامه عند حفظ الجهاز
        } catch (error: any) {
            alert("خطأ في الرفع: " + error.message);
        } finally {
            setIsUploading(false);
        }
    }




    // -------------------------------------------------------------------------
    // 5. دوال العمليات على البيانات (CRUD Operations)
    // -------------------------------------------------------------------------


    // دالة لإنهاء بلاغ صيانة طارئ وتغيير حالته إلى "تم الإصلاح"
    async function handleCompleteMaintenance(id: number) {
        const { error } = await supabase
            .from('maintenance_requests')
            .update({ status: 'Completed' })
            .eq('id', id);

        if (!error) {
            fetchEmergencyRequests(); // تحديث القائمة بعد الإصلاح
        } else {
            alert("حدث خطأ أثناء تحديث الحالة: " + error.message);
        }
    }



    // دالة حذف جهاز بشكل نهائي من النظام
    async function handleDelete(id: string) {
        if (confirm("⚠️ حذف نهائي للجهاز؟")) {
            const { error } = await supabase.from('Devices').delete().eq('id', id);
            if (!error) fetchDevices();
            else alert("خطأ في الحذف: " + error.message);
        }
    }



    // دالة حفظ البيانات (إضافة جهاز جديد أو تحديث جهاز حالي)
    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setProcessing(true);

        // تجهيز البيانات لإرسالها لقاعدة البيانات
        const payload = {
            name_of_device,
            serial_number,
            model,
            department,
            Status_of_Device,
            last_maintenance: last_maintenance || null,
            service_entry_date: service_entry_date || null,
            periodic_maintenance: periodic_maintenance || null,
            catalog_url: catalog_url || null
        };

        if (editingId) {
            // تحديث جهاز موجود
            const { error } = await supabase.from('Devices').update(payload).eq('id', editingId);
            if (error) {
                alert("خطأ في التحديث: " + error.message);
            } else {
                alert("تم تحديث بيانات الجهاز بنجاح ✅");
                setEditingId(null);
                setIsModalOpen(false);
                fetchDevices();
            }
        } else {
            // إضافة جهاز جديد لأول مرة
            const { error } = await supabase.from('Devices').insert([payload]);
            if (error) {
                alert("خطأ في الإضافة: " + error.message);
            } else {
                setIsModalOpen(false);
                fetchDevices();
            }
        }
        setProcessing(false);
    }




    // -------------------------------------------------------------------------
    // 6. دوال التحكم في النوافذ والطباعة (UI Helper Functions)
    // -------------------------------------------------------------------------


    // دالة لتجهيز نموذج الإدخال عند الرغبة في تعديل جهاز معين
    const startEdit = (device: any) => {
        setEditingId(device.id);
        setName(device.name_of_device || '');
        setSerial(device.serial_number || '');
        setModel(device.model || '');
        setDepartment(device.department || '');
        setStatus(device.Status_of_Device || 'نشط');
        setLastMaintenance(device.last_maintenance || '');
        setServiceEntry(device.service_entry_date || '');
        setPeriodic(device.periodic_maintenance || '');
        setCatalogUrl(device.catalog_url || '');
        setIsModalOpen(true);
    };



    // دالة لتفريغ جميع الحقول (Reset) عند إضافة جهاز جديد
    const resetForm = () => {
        setName(''); setSerial(''); setModel(''); setDepartment('');
        setLastMaintenance(''); setStatus('نشط'); setServiceEntry(''); setPeriodic('');
        setCatalogUrl('');
    };



    // دالة الطباعة وتوليد بطاقة التعريف الفنية مع كود الـ QR
    const handlePrint = (device: any) => {
        const deviceUrl = encodeURIComponent(`https://alghwaidi.vercel.app/device/${device.id}`);
        const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${deviceUrl}`;

        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(`
        <html dir="rtl">
          <head>
            <title>بطاقة تعريف جهاز - ${device.name_of_device}</title>
            <style>
              @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700&display=swap');
              body { font-family: 'Tajawal', sans-serif; display: flex; justify-content: center; padding: 20px; background: #fff; }
              .label-card { border: 3px solid #1e40af; padding: 20px; width: 350px; text-align: center; border-radius: 15px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
              .header { color: #1e40af; font-weight: bold; font-size: 20px; border-bottom: 2px solid #1e40af; padding-bottom: 10px; margin-bottom: 15px; }
              .info { font-size: 14px; margin: 8px 0; text-align: right; color: #333; }
              .qr-container { margin: 20px 0; background: #f8fafc; padding: 10px; border-radius: 10px; }
              .qr-container img { width: 150px; height: 150px; }
              .footer { font-size: 13px; margin-top: 15px; color: #1e40af; font-weight: bold; border-top: 1px dashed #cbd5e1; padding-top: 10px; }
              .highlight { color: #1e40af; font-weight: bold; }
            </style>
          </head>
          <body>
            <div class="label-card">
              <div class="header">نظام الغويدي للهندسة الطبية</div>
              <div class="info">🔹 <span class="highlight">الجهاز:</span> ${device.name_of_device}</div>
              <div class="info">🔹 <span class="highlight">الموديل:</span> ${device.model || '---'}</div>
              <div class="info">🔹 <span class="highlight">S/N:</span> ${device.serial_number}</div>
              <div class="info">🔹 <span class="highlight">القسم:</span> ${device.department}</div>
              <div class="qr-container"> <img src="${qrImageUrl}" alt="QR Code" /> </div>
              <div class="footer"> إشراف م. إبراهيم الغويدي </div>
            </div>
            <script>
              window.onload = function() { 
                setTimeout(function() { window.print(); window.close(); }, 500); 
              };
            </script>
          </body>
        </html>
      `);
            printWindow.document.close();
        }
    };




    // -------------------------------------------------------------------------
    // 7. واجهة المستخدم الرسومية (The Visual Layout - Return)
    // -------------------------------------------------------------------------


    return (
        <div className="min-h-screen bg-[#020617] text-slate-200 p-4 md:p-8 font-sans" dir="rtl">

            {/* رأس الصفحة (Header) */}
            <header className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center mb-8 gap-4 text-right">
                <div className="flex items-center gap-4 w-full text-right">
                    <div className="bg-blue-600 p-3 rounded-2xl shadow-lg"><Activity className="text-white" size={32} /></div>
                    <div>
                        <h1 className="text-3xl font-black text-white">نظام الغويدي للهندسة الطبية</h1>
                        <p className="text-slate-500 font-medium">لوحة التحكم والتحليل الفني</p>
                    </div>
                </div>
                <button onClick={() => { setEditingId(null); resetForm(); setIsModalOpen(true); }} className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-3 rounded-xl flex items-center gap-2 transition-all font-bold shadow-lg shrink-0">
                    <PlusCircle size={20} /> إضافة جهاز جديد
                </button>
            </header>



            {/* قسم بلاغات الطوارئ - يظهر فقط في حالة وجود بلاغات */}
            {requests.length > 0 && (
                <section className="max-w-7xl mx-auto mb-10">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="relative">
                            <div className="absolute inset-0 bg-red-500 rounded-full animate-ping opacity-75"></div>
                            <AlertTriangle className="text-red-500 relative z-10" size={24} />
                        </div>
                        <h2 className="text-xl font-black text-white">بلاغات صيانة عاجلة ({requests.length})</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {requests.map((req) => (
                            <div key={req.id} className="bg-red-500/5 border border-red-500/20 rounded-[2rem] p-5 backdrop-blur-sm shadow-xl shadow-red-500/5 flex flex-col justify-between">
                                <div>
                                    <div className="flex justify-between items-start mb-3">
                                        <span className="bg-red-500 text-white text-[10px] font-black px-3 py-1 rounded-full">حالة طارئة</span>
                                        <div className="flex items-center gap-1 text-slate-500 text-[10px]">
                                            <Clock size={12} />
                                            {new Date(req.request_date).toLocaleTimeString('ar-SA')}
                                        </div>
                                    </div>
                                    <h3 className="text-lg font-bold text-white mb-1">{req.device_name}</h3>
                                    <p className="text-slate-400 text-xs">كود الجهاز: {req.device_id}</p>
                                </div>
                                <button
                                    onClick={() => handleCompleteMaintenance(req.id)}
                                    className="mt-5 w-full bg-red-500 hover:bg-red-600 text-white py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-95"
                                >
                                    <CheckCircle2 size={16} /> تم الإصلاح (إيقاف البلاغ)
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
            )}



            {/* الجدول الرئيسي لعرض الأجهزة */}
            <main className="max-w-7xl mx-auto overflow-hidden text-right">
                <div className="bg-[#0f172a] rounded-3xl border border-slate-800 shadow-2xl overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-slate-900/50 text-slate-400 border-b border-slate-800">
                            <tr>
                                <th className="p-5 font-bold">المعلومات الفنية</th>
                                <th className="p-5 font-bold">التواريخ</th>
                                <th className="p-5 font-bold text-center">الحالة</th>
                                <th className="p-5 font-bold text-center">الإجراءات</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/40">
                            {devices.map((device) => (
                                <tr key={device.id} className="hover:bg-blue-600/[0.03] transition-all group">
                                    <td className="p-5 text-right">
                                        <div className="font-bold text-white text-lg">{device.name_of_device}</div>
                                        <div className="text-[11px] text-blue-500 font-mono mt-1">S/N: {device.serial_number} | {device.model}</div>
                                        <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-end gap-1">{device.department} <MapPin size={10} /></div>
                                    </td>
                                    <td className="p-5 text-right">
                                        <div className="text-xs space-y-1">
                                            <div className="text-slate-400 font-bold">دخول: {device.service_entry_date || '---'}</div>
                                            <div className="text-blue-400 italic">صيانة: {device.last_maintenance || '---'}</div>
                                        </div>
                                    </td>
                                    <td className="p-5 text-center">
                                        <span className={`px-4 py-1 rounded-full text-[10px] font-black border ${device.Status_of_Device === 'خارج الخدمة' ? 'bg-red-500/10 text-red-500 border-red-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
                                            {device.Status_of_Device}
                                        </span>
                                    </td>
                                    <td className="p-5">
                                        <div className="flex justify-center gap-2">
                                            <button onClick={() => handlePrint(device)} className="p-2 bg-slate-800 hover:bg-emerald-600 text-emerald-400 hover:text-white rounded-lg transition-all" title="طباعة"><Printer size={16} /></button>
                                            <button onClick={() => startEdit(device)} className="p-2 bg-slate-800 hover:bg-blue-600 text-blue-400 hover:text-white rounded-lg transition-all" title="تعديل"><Settings2 size={16} /></button>
                                            <button onClick={() => handleDelete(device.id)} className="p-2 bg-slate-800 hover:bg-red-600 text-red-400 hover:text-white rounded-lg transition-all" title="حذف"><Trash2 size={16} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </main>



            {/* نافذة الإضافة والتعديل المنبثقة (Modal) */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 z-[100]">
                    <div className="bg-[#0f172a] border border-slate-700 w-full max-w-2xl rounded-[2.5rem] p-8 shadow-2xl overflow-y-auto max-h-[90vh]">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-2xl font-black text-white">{editingId ? 'تعديل البيانات' : 'إضافة جهاز جديد'}</h3>
                            <button onClick={() => setIsModalOpen(false)} className="bg-slate-800 p-2 rounded-full text-slate-400 hover:text-white"><X size={20} /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5 text-right">
                            <div className="md:col-span-2">
                                <label className="text-xs font-bold text-slate-500 mr-2 uppercase">اسم الجهاز</label>
                                <input required placeholder="مثال: ميكروسكوب جراحي" value={name_of_device} onChange={(e) => setName(e.target.value)} className="w-full bg-[#020617] border border-slate-800 p-4 rounded-2xl text-white outline-none focus:border-blue-600 mt-1" />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-500 mr-2 uppercase">الموديل</label>
                                <input placeholder="Model" value={model} onChange={(e) => setModel(e.target.value)} className="w-full bg-[#020617] border border-slate-800 p-4 rounded-2xl outline-none" />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-500 mr-2 uppercase">السيريال نمبر</label>
                                <input placeholder="S/N" value={serial_number} onChange={(e) => setSerial(e.target.value)} className="w-full bg-[#020617] border border-slate-800 p-4 rounded-2xl outline-none font-mono text-blue-400" />
                            </div>
                            <div className="md:col-span-2 text-right">
                                <label className="text-xs font-bold text-slate-500 mr-2 uppercase">القسم</label>
                                <input placeholder="المكان" value={department} onChange={(e) => setDepartment(e.target.value)} className="w-full bg-[#020617] border border-slate-800 p-4 rounded-2xl outline-none" />
                            </div>

                            {/* حقل رفع الملفات السحابي */}
                            <div className="md:col-span-2 text-right">
                                <label className="text-xs font-bold text-blue-400 mr-2 uppercase">الكتالوج الفني (PDF)</label>
                                <div className="mt-2 flex items-center gap-4">
                                    <label className="flex-1 cursor-pointer">
                                        <div className="bg-[#020617] border-2 border-dashed border-slate-800 hover:border-blue-600 p-6 rounded-2xl flex flex-col items-center justify-center transition-all group">
                                            {isUploading ? (
                                                <Loader2 className="animate-spin text-blue-500" size={30} />
                                            ) : catalog_url ? (
                                                <div className="flex items-center gap-2 text-emerald-400">
                                                    <FileText size={24} /> <span className="text-sm font-bold">تم الرفع بنجاح ✅</span>
                                                </div>
                                            ) : (
                                                <>
                                                    <UploadCloud className="text-slate-600 group-hover:text-blue-500 mb-2" size={30} />
                                                    <span className="text-slate-500 text-xs font-bold uppercase">اضغط لرفع الكتالوج الفني</span>
                                                </>
                                            )}
                                        </div>
                                        <input type="file" accept=".pdf" onChange={handleFileUpload} className="hidden" disabled={isUploading} />
                                    </label>
                                    {catalog_url && <button type="button" onClick={() => setCatalogUrl('')} className="bg-red-500/10 text-red-500 p-4 rounded-2xl hover:bg-red-500 hover:text-white transition-all">حذف</button>}
                                </div>
                            </div>

                            <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800">
                                <label className="text-xs font-bold text-blue-500 mb-2 block uppercase text-right">دخول الخدمة</label>
                                <input type="date" value={service_entry_date} onChange={(e) => setServiceEntry(e.target.value)} className="w-full bg-transparent text-white outline-none" />
                            </div>
                            <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800">
                                <label className="text-xs font-bold text-emerald-500 mb-2 block uppercase text-right">آخر صيانة</label>
                                <input type="date" value={last_maintenance} onChange={(e) => setLastMaintenance(e.target.value)} className="w-full bg-transparent text-white outline-none" />
                            </div>
                            <div className="md:col-span-2">
                                <label className="text-xs font-bold text-slate-500 mb-2 block uppercase text-right">حالة الجهاز</label>
                                <select value={Status_of_Device} onChange={(e) => setStatus(e.target.value)} className="w-full bg-[#020617] border border-slate-800 p-4 rounded-2xl outline-none appearance-none text-right">
                                    <option value="نشط">نشط</option>
                                    <option value="تحت الصيانة">تحت الصيانة</option>
                                    <option value="خارج الخدمة">خارج الخدمة</option>
                                </select>
                            </div>
                            <button type="submit" disabled={processing || isUploading} className="md:col-span-2 bg-blue-600 hover:bg-blue-500 py-5 rounded-2xl font-black text-lg transition-all shadow-xl shadow-blue-600/20">
                                {processing ? 'جاري المعالجة...' : editingId ? 'حفظ التعديلات الحالية' : 'تأكيد وحفظ'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}