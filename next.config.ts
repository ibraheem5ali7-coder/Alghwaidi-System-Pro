/** @type {import('next').NextConfig} */
const nextConfig = {
  // هذه الدالة تقوم باصطياد أي زائر قادم من الرابط القديم وترميه للرابط الجديد مع الاحتفاظ برقم الجهاز
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'alghwaidi.vercel.app',
          },
        ],
        destination: 'https://alghwaidi-system-pro.vercel.app/:path*',
        permanent: true,
      },
    ]
  },
}

module.exports = nextConfig