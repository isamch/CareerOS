/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next 16 blocks cross-origin dev resources (HMR websocket) by default, which
  // leaves pages stuck on "Loading..." when opened from another device on the LAN.
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*'],
};

module.exports = nextConfig;
