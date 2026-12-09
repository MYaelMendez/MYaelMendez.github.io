# Your æ · White-label Studio

Static Home Screen app for æ Studio. Save locally, export the JSON profile, or import it in a new browser or a fork. The main site's white-label key is `ae-label-v1`. Export schema: `ae-white-label/1`; fields: glyph, name, accent. Nothing is uploaded. The editor opens offline after its first successful online load; the films, full homepage and atlas may require internet. Safari's installed web app can have its own storage; import the profile there if needed. The Home Screen icon is the app icon, not the visitor's glyph.

To fork: keep this directory alongside your homepage, adjust the three relative links for your site, then publish on a static HTTPS host. No dependencies, server, account, or keys. The app's service worker is scoped to this directory only.