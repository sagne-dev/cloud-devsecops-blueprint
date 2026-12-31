# ADR-015: One static page on GitHub Pages explains the project

- Status: Accepted
- Date: 2026-12-31

## Context

Most visitors see the project before they read its code. The README and `docs/` explain it well, but only to someone who is already interested. The API has no user interface, and the budget is zero.

## Decision

- **One page about the project, not an interface for the notes API.** The delivery path is the subject. A notes screen would suggest that the application matters, or that it runs somewhere.
- **Hosted on GitHub Pages**, which is [free for public repositories](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). It is separate from AWS: other folder, other workflow, no shared credentials.
- **React, built with Vite, and rendered to HTML during the build.** The page is readable without JavaScript. React adds two interactive parts: the lock animation and the cloud map. React Native was considered. It is made for phone apps, and would add a layer without a benefit to a web page.
- **Text is kept apart from layout**, in `site/src/content`. Tests compare it with the repository: linked files must exist, every ADR must be listed, and prices and commands must match the documentation.
- **The page says what never ran.** Staging and production are drawn as gates that have never opened.
- **No trackers, cookies or outside requests.** The font and photos are part of the site.
- **`publish-site.yml` builds and publishes in separate jobs.** Code from npm packages runs only in the first, which cannot publish.

| Dependency | Why |
|---|---|
| `react`, `react-dom` | Components and the interactive map |
| `@fontsource-variable/archivo` | The font, under the Open Font License, served from our own site |
| `vite`, `@vitejs/plugin-react` | Development server and build |
| `vitest`, `eslint`, `prettier`, `typescript` | The same tools as in `app/`, with React rules added |

Photos come from Unsplash. Its [license](https://unsplash.com/license) allows this use and does not require credits, so the page shows none. Sources: Wolfgang Weiser ([1](https://unsplash.com/photos/OYJai-wgyZM), [2](https://unsplash.com/photos/b4yYxgSe_kw), [3](https://unsplash.com/photos/jj0ZG04tfZ8), [4](https://unsplash.com/photos/HO2IE8QuS-E), [5](https://unsplash.com/photos/u5DFzdodROc)) and [John Cameron](https://unsplash.com/photos/alHtJGJMV6Q).

## Consequences

- A second package to update. Dependabot covers it, and CI runs its checks in a separate job that `CI passed` requires.
- A new ADR also needs one line in `site/src/content/decisions.ts`. A test fails until it is there.
- A change to the documentation can fail the tests of the site. That is intended, but not every number on the page is checked: test counts are copied by hand.
- The photos add about 4 MB to the repository. Browsers download only the size they need.
- GitHub Pages must be switched on once in the repository settings (`docs/setup.md`).

## Reconsider when

The page needs more than one language or many pages. Then a static site generator is a better fit.
