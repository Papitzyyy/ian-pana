# Portfolio of Ian Paña

One page about two projects, Tankful and InternTrack. Visitors can use parts of both on the page: a time clock with the real rules, a database that shows each person only their own rows, and the Tankful widget.

## See it

Open `dist/index.html`. A double-click is enough, no server needed.

## Change it

Your name, email, links and most of the texts are in `src/content.ts`. After a change, run:

```
npm run build
```

Your email address is on the page, so anyone who opens the site can read it. To change it, edit `email` in `src/content.ts`.

To see changes while you type, run `npm run dev` and open the address it prints. On a new computer run `npm install` once. You need Node.js 22.18 or newer.

## Put it online

Everything a host needs is in the `dist` folder.

- **Netlify:** open https://app.netlify.com/drop and drop the `dist` folder on the page.
- **Cloudflare Pages:** make a Pages project with direct upload, and upload the `dist` folder.
- **Vercel:** import the GitHub repository. Build command `npm run build`, output folder `dist`.

Then put the new address in `siteUrl` in `src/content.ts`, build again and upload again. Without it, links shared on LinkedIn or Messenger show no picture.

## Test it

```
npm test
```

The tests check the time clock against its rules and look through the built page for missing files, dead links inside the page, and an email address that should not be there.

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/content.ts` | The texts and links |
| `src/components` | The parts of the page |
| `src/lib` | The water, the glass letters, the moving drop, the time clock rules |
| `src/styles` | Colors, glass and layout |
| `public` | The tab icon and the picture for shared links |

The water and the red letters are drawn with WebGL. If a computer can't draw them, the page shows plain letters on a plain background. If it draws them too slowly, they stop moving and become a still picture. People who asked their system for less motion or less transparency get that here too.

## Credits

Icons: [Jiggicons](https://www.npmjs.com/package/jiggicons-react) and Mono by Jansen Cadorna. Toasts: Tastie. Letters: Mona Sans by GitHub. The license texts are in `dist/licenses.txt`.
