# Serenity Space member feed

The app uses Firebase Authentication, the default Firestore database and Firebase Hosting. Guest routes now redirect to the welcome screen or member feed. Old local posts and profiles stay on the device and are never uploaded.

## Release and feedback

The live site is [Serenity Space](https://nity-c9143.web.app/). Project `nity-c9143` uses Email/Password sign-in and the `(default)` Firestore Native database in London (`europe-west2`, Standard edition). The migration steps below only apply to databases with legacy records.

Run `npm run release` to publish to project `nity-c9143`. This checks lint and unit tests, builds the site and publishes the Firestore rules and Hosting files. The final HTTPS address printed by Firebase stays the same for future releases. Use that address for testers. Never share a loopback URL or the emulator login. Verify a direct visit to `/create-post`, a new signup, sign-out, login and a feedback submission before inviting testers.

Members can use **More → Send feedback**. Review the private `feedback` collection in the Firebase console. Each entry contains the category, message, page name, sender UID and server time. Access is restricted to project administrators with database access. The form does not include the URL query, photos, email or browser history. Check reports for sensitive content and remove them when no longer needed.

Open the HTTPS site directly in a browser to test the camera. An embedded browser or device may still block it. The camera only requests video. The site cannot override a denied permission.

## Migrating an existing database

1. Confirm the project and back up its database and current security rules. Compare the existing rules with `firestore.rules` and preserve policies for any unrelated collections. Pause registrations and profile writes by old clients during the migration. Keep the new client offline until migration and rule deployment finish.
2. Use a trusted administrator terminal with Node 22 or later. Supply a short-lived Google OAuth access token with Firestore read and write access through the process environment variable `FIRESTORE_MIGRATION_TOKEN`. Keep it out of source control and client environment files.
3. Run `node scripts/migrate-usernames.mjs PROJECT_ID` with the intended project ID. The default run only reads the username and ownership fields. Resolve reported invalid handles, duplicates and inconsistent reservations with the affected account owners before continuing. The script does not pick a winner.
4. Run `node scripts/migrate-usernames.mjs PROJECT_ID --apply` once the check is clean. Each claim and pending profile is created atomically only if both are absent. If interrupted, repeat the dry run, then resume. A final dry run should report zero remaining names. Remove the temporary token from the environment.
5. Deploy the reviewed rules with `firebase deploy --only firestore:rules --project PROJECT_ID` and release the new client. Verify registration, rename, posting and deletion with test accounts before reopening writes. The former client writes to private user documents and is incompatible with these rules.

Each existing username is reserved in lowercase. A pending profile exposes only that username and its pending status to members. The original `users/{uid}` record remains private. The owner reviews their public fields and saves once to enable posting. A rename releases the old reservation in the same transaction.

## Storage and scope

Each post stores its caption, tags, topic and optional compressed JPEG together. A photo can use up to 600,000 data URL characters. Cover and avatar limits are 350,000 and 150,000 respectively. Feed pages load 24 documents at a time. Explore searches loaded posts and their creators. Story visibility in the strip ends after 24 hours. The underlying document remains in storage until deleted. This release does not provide automatic data expiration. Reactions, comments, saves and follows last for the session.

## Local verification

For a fresh project, create a Firestore Native database named `(default)` before deploying the reviewed rules. Registration checks the empty `registrationStatus/v1` path with a server read before creating an email login. Leave it empty. The rules deny all client writes and only allow a get if the document does not exist. If that check fails, signup stops. Existing email accounts can still log in. With the database and rules ready, users missing both a profile and a legacy record resume at the username step.

To test the two services together, run `firebase emulators:start --only auth,firestore --project demo-serenity`. In a second terminal run `node tests/account.integration.mjs` or start an isolated browser preview with `npm run dev -- --mode emulators --host 127.0.0.1 --port 5176 --strictPort`. Use disposable credentials. Emulator accounts are temporary. Regular development and production builds continue to use the configured Firebase project.

Run `npm run lint`, `npm run build` and `node --test tests/profile.test.js tests/posts.test.js`. With the Firebase CLI and Java available, run `firebase emulators:exec --only firestore --project demo-serenity "node tests/firestore.integration.mjs"`. The suite installs the local rules into a disposable loopback emulator on port 8188, seeds test records and exercises migration, username contention and live publishing with simulated accounts. It never uses the configured live project.
