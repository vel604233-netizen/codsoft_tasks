import type { NextConfig } from "next";


const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      { source: "/students/:path*", destination: "/admin/students/:path*", permanent: false },
      { source: "/teachers/:path*", destination: "/admin/faculty/:path*", permanent: false },
      { source: "/courses/:path*", destination: "/admin/courses/:path*", permanent: false },
      { source: "/academics", destination: "/admin/departments", permanent: false },
      { source: "/timetable", destination: "/admin/timetable", permanent: false },
      { source: "/attendance", destination: "/admin/attendance", permanent: false },
      { source: "/examinations", destination: "/admin/examinations", permanent: false },
      { source: "/fees", destination: "/admin/finance", permanent: false },
      { source: "/requests", destination: "/admin/student-services", permanent: false },
      { source: "/certificates", destination: "/admin/certificates", permanent: false },
      { source: "/reports", destination: "/admin/reports", permanent: false },
      { source: "/settings", destination: "/admin/settings", permanent: false },
      { source: "/notifications", destination: "/admin/notifications", permanent: false },
      { source: "/portal/:section", destination: "/student/:section", permanent: false },
      { source: "/faculty/assessment", destination: "/faculty/assessments", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: {
      allowedOrigins: [
        "localhost:3000",
        // Add your forwarded domain if you're using one, e.g.:
        // "*.devtunnels.ms",
         "*.app.github.dev",
      ],
    },
  },

};

export default nextConfig;
