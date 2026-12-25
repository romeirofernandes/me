# Working in this repo

`frontend/` is the portfolio with Jumanji and Maverick, `blog/` is the blog and `maverick-worker/` runs multiplayer. Each installs its own packages.

## Keep checks cheap

- **Browser checks:** open pages with `scripts/browser.mjs`. Headless Chrome otherwise renders WebGL on the CPU, about six cores for Jumanji, and the slow frames hide real timing. The script also stops its own server and blocks outside hosts.
- **Servers:** stop the process you started. `pkill -f vite` also stops servers belonging to other sessions.
- **React Doctor:** run it once before the final commit of a change, not after each edit.
