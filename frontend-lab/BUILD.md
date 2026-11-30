# Build optimization report

## Before

| File | Size | Gzip |
| --- | ---: | ---: |
| `dist/index.html` | 0.47 kB | 0.30 kB |
| `dist/assets/index-nP1cghFt.css` | 15.19 kB | 3.91 kB |
| `dist/assets/index-C9iuYsyI.js` | 303.08 kB | 94.77 kB |

- JS file count: 1
- Total JS: 303.08 kB
- Total gzip: 94.77 kB
- Largest chunk: `index-C9iuYsyI.js` (303.08 kB, 94.77 kB gzip)

## After

| File | Size | Gzip |
| --- | ---: | ---: |
| `dist/index.html` | 0.72 kB | 0.37 kB |
| `dist/assets/index-C6Sp2Nf-.css` | 15.23 kB | 3.91 kB |
| `dist/assets/modern-DvpqVhF4.js` | 0.14 kB | 0.15 kB |
| `dist/assets/Login-j6dv84sS.js` | 0.14 kB | 0.15 kB |
| `dist/assets/NotFound-j6dv84sS.js` | 0.15 kB | 0.16 kB |
| `dist/assets/Card-Dw5ZR35W.js` | 0.25 kB | 0.22 kB |
| `dist/assets/rolldown-runtime-WkwZ5CU-.js` | 0.59 kB | 0.36 kB |
| `dist/assets/useUsers-ClnbNTAo.js` | 0.61 kB | 0.42 kB |
| `dist/assets/UserDetail-BdOC9WXc.js` | 1.22 kB | 0.63 kB |
| `dist/assets/Home-CarBr0cT.js` | 2.74 kB | 1.09 kB |
| `dist/assets/Users-CB7DSDGS.js` | 3.10 kB | 1.25 kB |
| `dist/assets/query-ContxsJR.js` | 28.64 kB | 8.84 kB |
| `dist/assets/index-P7yARxba.js` | 51.34 kB | 17.89 kB |
| `dist/assets/react-vendor-C7zjNxyP.js` | 218.75 kB | 68.30 kB |

- JS file count: 12
- Total JS: 307.73 kB
- Total gzip: 99.46 kB
- Largest chunk: `react-vendor-C7zjNxyP.js` (218.75 kB, 68.30 kB gzip)

## Chunk map

| Emitted chunk | Contents |
| --- | --- |
| `index-P7yARxba.js` | Application entry, layout, contexts, router setup, and shared application code |
| `react-vendor-C7zjNxyP.js` | React, React DOM, and React Router |
| `query-ContxsJR.js` | TanStack React Query |
| `Users-CB7DSDGS.js` | `/users` route |
| `UserDetail-BdOC9WXc.js` | `/users/:id` route |
| `Home-CarBr0cT.js` | Home route |
| `Login-j6dv84sS.js` | Login route |
| `NotFound-j6dv84sS.js` | Not-found route |
| `useUsers-ClnbNTAo.js` | Shared users query hook |
| `Card-Dw5ZR35W.js` | Shared Card component |
| `modern-DvpqVhF4.js` | TanStack Query React code path |
| `rolldown-runtime-WkwZ5CU-.js` | Rolldown runtime |

`Users-CB7DSDGS.js` and `useUsers-ClnbNTAo.js` are fetched when `/users` is opened. `Users-CB7DSDGS.js` was not present in the initial `/` script request list and was requested after navigation.

## Treemap screenshot

![Build treemap](./docs/build-treemap.png)

## Top 3 offenders

| Module/chunk | Size | Proposed action |
| --- | ---: | --- |
| `react-vendor-C7zjNxyP.js` | 218.75 kB (68.30 kB gzip) | Accept: React, React DOM, and router are required application infrastructure; keep one vendor cache chunk. |
| `index-P7yARxba.js` | 51.34 kB (17.89 kB gzip) | Review: continue moving route-only code behind lazy imports and keep shared app-shell code here. |
| `query-ContxsJR.js` | 28.64 kB (8.84 kB gzip) | Accept or split further only if server-state features are used outside it; React Query is already a separate vendor cache chunk. |

## Rolldown configuration

Vite 8 uses Rolldown. The initial `manualChunks` object was rejected. `rolldownOptions.output.codeSplitting` now groups React/React DOM/React Router and TanStack Query into vendor chunks:

```js
rolldownOptions: {
  output: {
    codeSplitting: {
      groups: [
        {
          name: 'react-vendor',
          test: /(?:^|\/)node_modules\/(?:react|react-dom|react-router-dom)\//,
        },
        {
          name: 'query',
          test: /(?:^|\/)node_modules\/@tanstack\/react-query\//,
        },
      ],
    },
  },
},
```

## Webpack mapping

The same split would be expressed as separate entry/vendor groups and `splitChunks` in Webpack:

```js
module.exports = {
  entry: './src/main.jsx',
  output: { filename: '[name].[contenthash].js', clean: true },
  optimization: { splitChunks: { chunks: 'all' } },
  module: {
    rules: [
      { test: /\.jsx?$/, use: 'babel-loader' },
      { test: /\.css$/, use: ['style-loader', 'css-loader'] },
    ],
  },
};
```

## Cache

Vite uses hashed filenames for emitted chunks. A content change updates the hash, while unchanged chunks keep the same filename. This makes immutable caching safe: static responses can use `Cache-Control: immutable`, so browsers reuse unchanged chunks without re-downloading them. HTML should remain revalidated because it points to the current hashed filenames.
