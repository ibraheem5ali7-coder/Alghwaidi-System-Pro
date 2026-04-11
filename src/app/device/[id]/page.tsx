"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useParams } from 'next/navigation';
import { Activity, MapPin, Monitor, Calendar, ShieldCheck, Clock, Wrench, ArrowRight, ClipboardList } from 'lucide-react';
import Link from 'next/link';

export default function DeviceMobileView() {
  const params = useParams();
  const [device, setDevice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [requestSent, setRequestSent] = useState(false);

  useEffect(() => {
    if (params.id) {
      fetchDeviceDetails();
    }
  }, [params.id]);

  async function fetchDeviceDetails() {
    try {
      const { data, error } = await supabase
        .from('Devices') 
        .select('*')
        .eq('id', params.id)
        .single();

      if (data) setDevice(data);
    } catch (err) {
      console.error("Error fetching device details:", err);
    } finally {
      setLoading(false);
    }
  }

  // --- هذا هو الجزء الوحيد الذي تم تعديله لضمان النجاح ---
  async function handleMaintenanceRequest() {
    if (!device) return;

    try {
      const { error } = await supabase
        .from('maintenance_requests') 
        .insert([
          { 
            device_id: device.id.toString(), 
            device_name: device.name_of_device,
            status: 'Pending'
          }
        ]);

      if (!error) {
        alert("تم إرسال طلب الصيانة بنجاح للمهندس إبراهيم");
        setRequestSent(true);
      } else {
        alert("خطأ من السيرفر: " + error.message);
      }
    } catch (err: any) {
      alert("عذراً: " + err.message);
    }
  }
  // -------------------------------------------------------

  if (loading) return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center text-blue-500 font-bold p-6 text-center" dir="rtl">
        جاري استدعاء البيانات الفنية من السيرفر...
    </div>
  );

  if (!device) return (
    <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center text-slate-400 p-6 text-center" dir="rtl">
      <div className="bg-red-500/10 p-6 rounded-full mb-4">
        <Activity size={48} className="text-red-500" />
      </div>
      <h2 className="text-2xl font-bold text-white mb-2">عذراً، لم يتم العثور على الجهاز</h2>
      <p>تأكد من سلامة الباركود أو تواصل مع إدارة الهندسة الطبية.</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans pb-10" dir="rtl">
      <div className="bg-gradient-to-b from-blue-700 to-blue-900 p-8 rounded-b-[3rem] shadow-2xl text-center">
        <div className="bg-white/10 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 backdrop-blur-md border border-white/20">
          <Activity className="text-white" size={32} />
        </div>
        <h1 className="text-xl font-black text-white">نظام الغويدي للهندسة الطبية</h1>
        <p className="text-blue-200 text-xs mt-1 font-medium tracking-wide">Digital Maintenance Card</p>
      </div>

      <main className="p-6 -mt-8">
        <div className="bg-[#0f172a] rounded-[2.5rem] border border-slate-800 shadow-2xl p-6 mb-6">
          <div className="flex justify-between items-start mb-6">
            <div className="text-right">
              <span className={`px-4 py-1 rounded-full text-[10px] font-black border ${
                device.Status_of_Device === 'خارج الخدمة' ? 'bg-red-500/10 text-red-500 border-red-500/20' : 
                device.Status_of_Device === 'تحت الصيانة' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
              }`}>
                {device.Status_of_Device || 'نشط'}
              </span>
              <h2 className="text-2xl font-black text-white mt-3 leading-tight">{device.name_of_device}</h2>
              <p className="text-blue-500 font-mono text-sm mt-1">{device.model || 'Generic Model'}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <InfoItem icon={<Monitor size={18}/>} label="السيريال نمبر (S/N)" value={device.serial_number} isMono />
            <InfoItem icon={<MapPin size={18}/>} label="القسم / الموقع" value={device.department} />
            <div className="grid grid-cols-2 gap-4">
              <InfoItem icon={<Clock size={18}/>} label="دخول الخدمة" value={device.service_entry_date || 'غير مسجل'} />
              <InfoItem icon={<ShieldCheck size={18}/>} label="آخر صيانة" value={device.last_maintenance || 'لا يوجد سجل'} />
            </div>
            <InfoItem icon={<ClipboardList size={18}/>} label="دورية الصيانة" value={device.periodic_maintenance || 'غير محددة'} />
          </div>

          {/* زر تحميل الكتالوج الفني - يظهر فقط في حال وجود رابط */}
          {device?.catalog_url && (
            <div className="mt-6 border-t border-slate-800 pt-6">
              <a 
                href={device.catalog_url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-black text-lg flex items-center justify-center gap-3 transition-all shadow-lg shadow-emerald-600/20 active:scale-95"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                تحميل الكتالوج الفني (PDF)
              </a>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <button 
            onClick={handleMaintenanceRequest}
            disabled={requestSent}
            className={`w-full ${requestSent ? 'bg-slate-700' : 'bg-blue-600 hover:bg-blue-500'} text-white p-5 rounded-2xl font-bold flex justify-center items-center gap-3 shadow-lg shadow-blue-600/20 transition-all active:scale-95`}
          >
            <Wrench size={20} />
            {requestSent ? 'تم إرسال بلاغ الصيانة' : 'طلب صيانة طارئة'}
          </button>
          
          <Link href="/" className="w-full bg-slate-800 text-slate-300 p-5 rounded-2xl font-bold flex justify-center items-center gap-3 border border-slate-700">
            <ArrowRight size={20} />
            لوحة الإدارة الرئيسية
          </Link>
        </div>

        <div className="mt-12 text-center">
          <p className="text-[10px] text-slate-600 uppercase tracking-[0.3em]">إشراف المهندس إبراهيم الغويدي</p>
          <div className="h-1 w-12 bg-blue-600/30 mx-auto mt-2 rounded-full"></div>
        </div>
      </main>
    </div>
  );
}

function InfoItem({ icon, label, value, isMono = false }: any) {
  return (
    <div className="flex items-center gap-4 bg-[#020617]/50 p-4 rounded-2xl border border-slate-800/50">
      <div className="bg-slate-800 p-2.5 rounded-xl text-blue-500 shadow-inner">{icon}</div>
      <div className="text-right">
        <p className="text-[10px] text-slate-500 font-bold uppercase mb-0.5">{label}</p>
        <p className={`text-white font-bold ${isMono ? 'font-mono text-sm tracking-tighter' : 'text-sm'}`}>{value || '---'}</p>
      </div>
    </div>
  );
}