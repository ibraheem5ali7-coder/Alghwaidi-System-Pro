module.exports = {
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