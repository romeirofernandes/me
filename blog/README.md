# blog.romeiro.dev

my blog. vite + react, posts are mdx files, deployed on vercel from `main`.

```sh
npm install
npm run dev      # http://localhost:5173
npm run build
```

## writing a post

1. make `posts/<slug>.mdx` - the file name is the url, so `posts/my-trip.mdx` lives at `/blogs/my-trip`
2. put its images in `public/<slug>/`
3. push to `main` and it's live

that's it - the index, word count, read time, table of contents, prev/next links and view counter all come from the file.

```mdx
---
title: my trip to goa
description: one line for the index and the link preview.
date: 2026-08-14
---

<Tldr>went to goa, ate too much, came back broke.</Tldr>

well, it started like this...

## the first day

normal markdown works - **bold**, _italic_, [links](https://romeiro.dev), lists, `code`, > quotes.

<Figure src="/my-trip/beach.webp" alt="the beach at 6am" caption="the beach at 6am" />
```

- `title` is lowercase, like the rest of the post
- `date` is `YYYY-MM-DD`
- add `draft: true` to keep a post off the live site while you write it (it still shows up in `npm run dev`)
- every `##` heading becomes a link in the sidebar, so keep them short

## components

these are available in every post without importing anything.

| component | what it does |
| --- | --- |
| `<Tldr>...</Tldr>` | the boxed summary at the top of a post |
| `<Figure src alt caption size />` | a numbered figure that opens full screen on click. `size` is `sm`, `md` or `lg` (default) |
| `<Gallery>` | puts the `<Figure>`s inside it side by side |
| `<Video src caption poster />` | a video with simple controls |
| `<Hint note="...">text</Hint>` | wavy-underlined text that shows `note` on hover or tap |
| `<Features>` + `<Feature title favorite>` | a list of rows that open up, with an all / favourites switch when any row is a favourite |
| `<Display>team t-rex</Display>` | one big line of text, for the moments that deserve it |
| `<Aside>...</Aside>` | a quiet side note, like a `ps:` |

## structure

```
posts/              the posts, one mdx file each
public/<slug>/      images and videos for each post
plugins/posts.js    reads every post at build time - metadata, word count, headings
src/
  pages/            home, post, resources, hackathons, newsletter pages
  components/
    layout/         header, footer, theme toggle, page shell
    post/           sidebar, progress bar and post navigation
    mdx/            figures, callouts and other post components
    pond/           water, fish and the stone rim
    cursors/        live reader cursors and controls
    home/           the index
    ui/             small shared pieces
  lib/              posts, views, newsletter, firebase, motion
```

## env

copy these into `.env` (never commit it):

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_DATABASE_URL=
```
