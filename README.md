Signaling Server for WP Group Voice + Chat
------------------------------------------

This simple server uses socket.io to handle signaling and chat relay.

Install:
  cd signaling-server
  npm install

Run:
  node server.js
  OR
  npm start

Notes:
- Use HTTPS/WSS in production (reverse-proxy with nginx + SSL or host on a platform).
- Add authentication and token checks tied to your WordPress site.
- Add TURN servers for reliable NAT traversal.
