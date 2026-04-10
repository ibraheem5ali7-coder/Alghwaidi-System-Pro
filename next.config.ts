/** @type {import('next').NextConfig} */
const nextConfig = {
  // هذا الجزء هو المسؤول عن جعل الباركود القديم يفتح النظام الجديد
  async redirects() {
    return [
      {
        source: '/device/:id',
        destination: 'https://alghwaidi-system-pro.vercel.app/device/:id',
        permanent: true,
      },
    ]
  },
};

export default nextConfig;