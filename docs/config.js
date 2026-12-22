/* Public deployment address, never put a token here. When the game is served
   by its own Node server (including localhost and Render), it uses the same origin. */
window.SKY_SERVER = location.hostname.endsWith('.github.io') ? 'https://rudky-sky-post.onrender.com' : location.origin;
