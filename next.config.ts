/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      {
        // عندما يقرأ الجوال الباركود القديم (alghwaidi.vercel.app/device/32)
        source: '/device/:id',
        // سيقوم السيرفر بتحويله فوراً لهذا الرابط لكي تظهر البيانات
        destination: 'https://alghwaidi-system-pro.vercel.app/device/:id',
        permanent: true,
      },
    ]
  },
};

export default nextConfig;