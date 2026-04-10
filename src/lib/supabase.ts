import { createClient } from '@supabase/supabase-js';

// الرابط صحيح بناءً على مشروعك
const supabaseUrl = 'https://iukftmwbssnzsndnszxp.supabase.co'; 

// اذهب إلى موقع Supabase -> Settings -> API 
// وانسخ مفتاح (anon public) كاملاً وضعه هنا بدلاً من النجوم
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml1a2Z0bXdic3NuenNuZG5zenhwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2MzM5MzEsImV4cCI6MjA5MTIwOTkzMX0.p6ymBarL2ajAaw7PeY-UFNEYu2jlL2gknLowoAJ3VOc'; 

export const supabase = createClient(supabaseUrl, supabaseKey);