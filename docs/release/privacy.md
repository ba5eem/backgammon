# Matchroom privacy policy maintenance

The website route is the public policy for Backgammon on iPhone, the Matchroom website and the playable PWA. Update the public route when data handling or the support contact changes.

- [Public privacy policy](https://matchroom.cyclebyte.dev/privacy)
- [Public support](https://matchroom.cyclebyte.dev/support)
- [Apple App Privacy disclosures](https://developer.apple.com/app-store/app-privacy-details/)

The iPhone app uses SQLite, UserDefaults and its app sandbox for game records, preferences, analysis and profile photos. Gameplay and the bundled Open Sage engine run locally. The web game stores play data in browser storage. The service worker caches local gameplay resources after the first online load. The static website serves assets through Azure; normal request processing is different from app analytics or tracking.

The app can open external links in the system browser and hand a player-selected payload to another app through a share sheet. The user decides where to send it. Feedback diagnostics require explicit selection and a preview. Keep the public GitHub reporting warning in the policy and support pages, and offer a private support route once a dedicated address is verified. Do not assume that the GitHub commit author email is a public support address.

The production domain registered on Azure is `matchroom.cyclebyte.dev`. The requested `matchroom.cyclebyte.com` had no DNS record during release preparation.
