# Woord release and ownership handoff

## Release checklist

1. Use the [build instructions](DEVELOPMENT.md#quick-start) from a clean checkout. Run `npm run build` and `npm test`. Save a copy of the previous release outside the build folder.
2. Run `node tests/update.test.ts path/to/previous/dist`. This checks progress across two service-worker upgrades and an offline relaunch. On a real phone, test lesson audio, a JSON round trip, offline launch and Settings → Update app.
3. Publish the contents of `dist/` to the Pages branch `gh-pages`. The source branch is `main`. Keep the site at its existing HTTPS origin and path whenever possible. Check the live HTML, hashed assets and service worker together.
4. Retain the previous release commit. If a rollback is needed, republish that build after checking that it can read records saved by the new release.

## Learner continuity

The current site is https://kallesi.github.io/woord/. Transferring a repository can change its Pages address. A redirect cannot transfer browser storage. Before changing origins, keep the old installation available for export and tell learners to save a JSON backup outside the app. Restore it in the new installation. A native app also has its own storage.

The Dutch record uses `woord-v1` and the external JSON format uses version 2. Word IDs are positions in `data/deck.json`. Preserve the positions and the matching audio offsets. The lesson order lives separately in `src/course.ts`. The repository contains course materials and code. There is no central learner database to deliver.

## Rights and assets to review before sale

| Material | Evidence and transfer checks |
| --- | --- |
| Vocabulary pictograms | [Mulberry Symbols](https://github.com/mulberrysymbols/mulberry-symbols), © 2018–2026 Steve Lee, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Preserve attribution and share adaptations of the symbols under the same license. |
| Application code and original artwork | The package declares ISC. Confirm copyright holders, contributor permissions and the scope of any transfer. Existing public releases may be reused under their original terms. |
| Dutch deck | The [data notes](DEVELOPMENT.md#data) identify the source and CC BY-SA 4.0 terms. Preserve attribution and share-alike terms for the adapted deck. Arrange Dutch editorial review of glosses and examples. |
| Audio | [Recording credits](public/credits.html) identify the ten human recordings and the Supertonic 3 AI voice. Preserve attribution, check the terms for each recording and the voice model, and retain source files and generation settings where available. The runtime packs are checked in. See the [build notes](DEVELOPMENT.md#audio-placement-and-personalization) for regeneration and verification. |
| Dependencies | [Notices](public/notices.txt) accompany the shipped assets. Review the locked dependencies and native SDK licenses for each distribution channel. |
| Infrastructure | Confirm repository administration, Pages settings, domains and any signing or store accounts separately. Use the recipient’s credentials and keep private keys outside Git. |

The Capacitor application ID is provisional. The project includes web assets and configuration for generating native projects. Device testing, signing and store submission are separate release steps.
