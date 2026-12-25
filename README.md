# Rehnuma Karachi

A simple phone app that guides people in Karachi from a problem to its solution. Its main focus is keeping the city clean (Saaf Karachi). Every screen is in easy English with easy Urdu (اردو) below it.

**This is a prototype. It is not an official government service, and no government office reads the reports.** In a real emergency call **15** (Police) or **1122** (Rescue).

## AI use

This app was built with [Claude](https://claude.ai), Anthropic's AI assistant. Claude wrote the code and the Urdu text. A fluent Urdu reader should check the wording. The app itself does not use live AI: the messages and solution steps are fixed text.

## What it does

**Public**
- Press Public and type a name in the popup. No password.
- Send a report with category, name, area name, full address or GPS, problem title and details. Each report gets a tracking code such as `PANI-4827`.
- A small popup opens when work starts and when the problem is solved. It opens live, or the next time the app is opened. Each popup shows once.
- My Reports keeps the status and every message.
- Map with your own reports, and a "Show demo problem" button. Demo entries are marked DEMO everywhere.
- Bus routes and fares (samples), demo SOS (simulation only), bill calculator, food donation form.

**Department**
- Six accounts, one for each category. Sign in with a department and a secret access code.
- Each department sees only its own category, live. New reports have an orange border and a New badge.
- There are three statuses: **New**, **In Progress** and **Completed**. A report is New until the department presses **In Progress**, then **Completed**. Status only moves forward.
- The public user automatically gets a popup, in English and Urdu:
  - In Progress: "Work on your problem has started."
  - Completed: "Your problem has been solved."

**Reset Demo**
- The button on the first screen asks for a reset code, then deletes all complaints and messages from Firestore. Other open phones update live.
- It also clears the app's saved data and signs out on the phone where it was pressed. Other phones stay signed in.
- The reset code is the password of a separate admin account in Firebase. It is not written in any file.

## Set up Firebase (free Spark plan, no bank card)

Use a computer for this part. It takes about 30 minutes.

### 1. Make a project
1. Open https://console.firebase.google.com and sign in with a Google account.
2. Create a new project named `rehnuma-karachi`. Google Analytics is not needed. Stay on the **Spark** plan.

### 2. Connect the app
1. On the project page, add a **Web** app (the `</>` icon). Name it `Rehnuma`. Do not tick Firebase Hosting.
2. Firebase shows a block called `firebaseConfig` with 6 or 7 values.
3. Open `firebase-config.js` in Notepad and replace each `PASTE_HERE` with the matching value. Keep the quote marks, and keep the words `export const firebaseConfig`. If Firebase also shows `measurementId`, leave it out.

These values are not secret. The security rules protect the data.

### 3. Turn on sign-in
1. Open **Security > Authentication** and press **Get started**.
2. In **Sign-in method**, turn on **Email/Password** (only the first switch) and **Anonymous**.

### 4. Make the six department accounts
In **Authentication > Users**, press **Add user** six times. Type these emails exactly. They are not real mailboxes.

| Department | Email | category |
| --- | --- | --- |
| Saaf Karachi | `saaf@rehnuma-karachi.example` | `saaf` |
| Paani Alert | `paani@rehnuma-karachi.example` | `paani` |
| Safar Saathi | `safar@rehnuma-karachi.example` | `safar` |
| Mehfooz | `mehfooz@rehnuma-karachi.example` | `mehfooz` |
| Bijli Buddy | `bijli@rehnuma-karachi.example` | `bijli` |
| Khidmat | `khidmat@rehnuma-karachi.example` | `khidmat` |

The **password** you type for each one is its secret access code. Use a different code for each, with 12 or more characters. Keep the codes on paper or in a password manager. Never write them in these files or on GitHub.

### 5. Make the database
1. Open **Databases & Storage > Firestore** and press **Create database**.
2. If it asks for an edition, choose **Standard**. Choose a location near Karachi, such as `asia-south1` (Mumbai). It cannot be changed later.
3. Choose **Production mode**, then **Create**.

### 6. Add the security rules
1. In Firestore, open the **Rules** tab and delete everything there.
2. Copy all the text from `firestore.rules`, paste it in, and press **Publish**.
3. Do this again whenever `firestore.rules` changes. Uploading the file to GitHub does not change the rules in Firebase.

### 7. Link each account to its department
Without this step, a department cannot sign in.

1. In **Authentication > Users**, copy the **User UID** of the `saaf` account.
2. In Firestore, open the **Data** tab and press **Start collection**. Collection ID: `departments`
3. Document ID: paste the User UID. Do not use Auto-ID.
4. Add one field. Name: `category`, type: `string`, value: `saaf`. Press **Save**.
5. For the other five, press **Add document** in the same collection. Use each account's own UID and the category from the table above, in small letters.

### 8. Make the admin account for Reset Demo
1. In **Authentication > Users**, press **Add user**. Email: `admin@rehnuma-karachi.example`. The password is your secret reset code. Use 12 or more characters, different from every department code.
2. Copy the **User UID** of this new account.
3. In Firestore, open the **Data** tab and the `departments` collection. Press **Add document**.
4. Document ID: paste the User UID. Add one field. Name: `category`, type: `string`, value: `admin`. Press **Save**.

Reset Demo does not delete the accounts or the `departments` documents.

## Publish free on GitHub Pages

1. Sign in at github.com. Press **+**, then **New repository**. Name it `rehnuma-karachi` and choose **Public**.
2. Choose **uploading an existing file**. Select all the files inside the unzipped folder (not the zip) and press **Commit changes**.
3. Open **Settings > Pages**. Source: **Deploy from a branch**. Branch: **main** and **/(root)**. Press **Save**.
4. Wait up to 10 minutes, then open `https://YOUR-USERNAME.github.io/rehnuma-karachi/`

## Test with two phones

Open the web address on both phones.

1. **Phone A:** press Public, type a name in the popup, press Sign In.
2. **Phone B:** press Department, choose **Paani Alert**, type its access code, press Sign in.
3. **Phone A:** press Report and choose Paani Alert. Fill in the form and press **Send Report**. A popup shows the tracking code, and My Reports shows **New**.
4. **Phone B:** the report appears by itself under New, with an orange border. Press it to open it.
5. **Phone B:** press **In Progress**. **Phone A** shows the popup "Work on your problem has started." and the second circle turns green.
6. **Phone A:** press OK, then close the app fully (swipe it away).
7. **Phone B:** press **Completed** twice. The second press confirms.
8. **Phone A:** open the app again. It still knows your name, and the popup "Your problem has been solved." opens. In My Reports all three circles are green.
9. **Phone A:** close and open the app once more. No popup opens.
10. **Phone B:** go back to the list. The report is now under **Completed**.
11. **Privacy check:** on Phone B, sign out and sign in as **Bijli Buddy**. The Paani report must not be there.

**Test Reset Demo**

1. **Phone A:** send a new Paani report. **Phone B:** sign in as Paani Alert, open the report and press In Progress. Leave the popup open on Phone A.
2. **Phone B:** go to the first screen: press the back arrow until you see Public and Department. Press **Reset Demo**, type a wrong code. It says "Wrong reset code" and nothing is deleted.
3. **Phone B:** type the correct reset code and press **Delete everything**. It returns to the first screen, signed out.
4. **Phone A:** the popup closes by itself and My Reports is empty.
5. In the Firebase console, `reports` is gone from Firestore and `departments` is still there.

## If something does not work

| Message | What to check |
| --- | --- |
| Setup is not finished | `firebase-config.js` still has `PASTE_HERE`, or sign-in is not turned on (step 3) |
| Wrong access code | The email in Firebase is not exactly as in the table, or the password is different |
| Account is not linked | Step 7 (or step 8 for the admin): the Document ID must be the User UID, and `category` must match |
| Not saved. Firebase refused the change | Step 6: the rules in Firebase are older than the app. Paste the newest `firestore.rules` and press Publish |
| Not allowed | Step 6: the rules were not pasted fully or not published |
| Some app files are old | Upload `index.html`, `app.js`, `backend.js` and `sw.js` from the same zip. The first screen must show the same version on every phone |

## Good to know

- Updates are live while the app is open. The app does not send a phone notification when it is closed.
- Public users have no password. The same person stays signed in after closing the app, but only in the same browser on the same phone. Private windows and clearing browser data make a new user.
- On iPhone, the installed app and Safari count as two different users. Install the app first, then type the name inside the installed app.
- A public user can delete a report only before the work has started.
- Status only moves forward, one step at a time. To fix a mistake, change it in the Firebase console.
- To change an access code or the reset code, delete that account, add it again with a new password, and make a new `departments` document with the new UID. Delete the old document.
- The free plan allows 50,000 reads and 20,000 writes a day, and 1 GiB of stored data (checked December 2026). If a daily limit is reached, the app stops working until the next day. It does not charge money.
- Anyone with the web address can send reports, so test data and false reports are possible. A real service would need stronger checks.
- Bus routes, fares and phone numbers were checked in December 2026 and can change. The bill rate and tax are sample values. Pins from a typed address are approximate.

## Files

| File | What it is |
| --- | --- |
| `index.html`, `style.css` | All the screens, colors and layout |
| `data.js` | Categories, steps, routes, helplines and demo spots, as [English, Urdu] pairs |
| `app.js` | How the app works |
| `backend.js` | Everything that talks to Firebase |
| `firebase-config.js` | Your Firebase settings (not secret) |
| `firestore.rules` | Security rules to paste into Firebase |
| `sw.js`, `manifest.webmanifest` | Offline use and install |
| `header.gif`, `logo-v2.png`, `icon-v2-*.png`, `apple-touch-icon-v2.png` | Moving header picture, logo and app icons |
| `firebase-app.js`, `firebase-auth.js`, `firebase-firestore.js`, `leaflet.js`, `leaflet.css`, `font-*.woff2` | Firebase, map library and fonts, see `THIRD-PARTY-LICENSES.txt` |

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
