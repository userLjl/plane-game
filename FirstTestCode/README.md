# Cartoon Plane Battle (Mobile Web)

This is a vertical cartoon-style airplane shooter game built with plain HTML5 canvas and JavaScript.

## Features

- Vertical mobile-friendly layout
- Touch drag movement
- Auto shooting
- Random enemy spawn
- Boss wave battle (every fixed number of waves)
- Collision + explosion effects
- Powerups: double shot and shield
- Score and HP UI
- Start page sound toggle
- Game over and restart

## Run locally

Option 1 (direct open):

- Double-click `index.html` in your browser.

Option 2 (recommended local server):

- Use any static server tool and open the shown URL.

## Deploy for "click link to play"

You can deploy these static files to:

- Vercel
- Netlify
- GitHub Pages

After deployment, share the generated URL and users can play directly on mobile browsers.

## WeChat share text and cover config

This project includes:

- `share-cover.svg` as share cover image
- `window.WECHAT_SHARE_CONFIG` in `game.js`
- `wechat-share.js` to call WeChat JS-SDK if `wx` is available

Update these values in `game.js`:

- `title`
- `desc`
- `link`
- `imgUrl`

If you want sharing inside WeChat, your server must inject and initialize WeChat JS-SDK (`wx.config`) with a valid signature for the current URL, then `wechat-share.js` will apply the config automatically.
