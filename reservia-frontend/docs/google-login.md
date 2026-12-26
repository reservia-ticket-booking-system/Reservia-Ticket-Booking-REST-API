# Google login

"Sign in with Google" stands on the log in and the create account page. It needs a
Client ID from Google. Without one the button is hidden and everything else works as
before.

## Make the Client ID

It is free and needs no card. One person of the team does it once with a Google
account.

1. Open <https://console.cloud.google.com/auth/clients> and make a new project named
   `Reservia`.
2. If Google asks to set up the app first, press **Get started**: app name `Reservia`,
   your own email as support and contact email, audience **External**.
3. Press **Create client** and pick **Web application**.
4. Add these addresses under **Authorized JavaScript origins**, without a `/` at the
   end:

   | Address | For |
   | --- | --- |
   | `http://localhost` | Every PC, Google wants it next to the ones with a port |
   | `http://localhost:3001` | The website on your PC |
   | `http://localhost:8080` | Docker and Kubernetes on your PC |
   | `https://your-domain` | The real website, later |

   **Authorized redirect URIs** stays empty.
5. Press **Create** and copy the Client ID. It ends with `.apps.googleusercontent.com`.

Google also makes a client secret. Nothing here uses it, so do not copy it anywhere.
The Client ID itself is not a secret: every visitor's browser gets it.

Before the real website opens, press **Publish app** on the **Audience** page. The
login reads only name and email, so Google does not have to check the app.

## Where it goes

The same line goes to the backend and to the website:

```
GOOGLE_CLIENT_ID=....apps.googleusercontent.com
```

| Where it runs | File |
| --- | --- |
| Your PC | `reservia/.env` and `reservia-frontend/.env` |
| Docker | `.env` in the main folder, both read it |
| Kubernetes | `k8s/.env`, both read it |

Start both again afterwards. The website does not need a new build.

## Try it

1. Open `http://localhost:3001/login`, press the button and pick an account.
2. A new person lands on the home page as a customer and gets a welcome mail.

| What you see | Why |
| --- | --- |
| No button | The website has no `GOOGLE_CLIENT_ID`, or an ad blocker stops Google |
| "The given client ID is not found" in the browser console | The ID has a typing mistake |
| "The given origin is not allowed" in the browser console | The address is missing in step 4. A change there can take a few minutes |
| "Google login is not ready" | The backend has no `GOOGLE_CLIENT_ID` |
| "Google login did not work" | Website and backend have different IDs, or the PC clock is wrong |
| "This email already has an account" | The account has a password and Google does not run this mailbox, so the password is needed |
